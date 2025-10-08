using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;
using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using TaskStatusEnum = HaccpSuite.Core.Enums.TaskStatus;


namespace HaccpSuite.Infrastructure.Services
{
    public class TaskSchedulerService : ITaskSchedulerService
    {
        private readonly ApplicationDbContext _db;
        public TaskSchedulerService(ApplicationDbContext db) => _db = db;

        public async Task<int> ScheduleAsync(int days)
        {
            if (days < 1 || days > 31) throw new ArgumentOutOfRangeException(nameof(days));

            var startUtc = DateTime.SpecifyKind(DateTime.UtcNow.Date, DateTimeKind.Utc);
            var endUtc = startUtc.AddDays(days);

            // active templates
            var templates = await _db.TaskTemplates
                .AsNoTracking()
                .Where(t => t.IsActive)
                .ToListAsync();

            // ✅ collect existing by Ticks so Kind/Z never breaks equality
            var existing = await _db.ScheduledTasks
                .Where(s => s.DueAtUtc >= startUtc && s.DueAtUtc < endUtc)
                .Select(s => new { s.TaskTemplateId, Ticks = s.DueAtUtc.Ticks })
                .ToListAsync();

            var keys = new HashSet<string>(existing.Select(e => $"{e.TaskTemplateId}|{e.Ticks}"));

            var added = 0;
            foreach (var t in templates)
            {
                var tod = (t.TimeOfDay ?? new TimeOnly(9, 0)).ToTimeSpan();

                IEnumerable<DateTime> duesUtc =
                    t.Frequency == TaskFrequency.Daily
                        ? Enumerable.Range(0, days).Select(i => startUtc.AddDays(i).Add(tod))
                        : (t.Frequency == TaskFrequency.Weekly && t.DayOfWeekMask.HasValue)
                            ? Enumerable.Range(0, days)
                                .Select(i => startUtc.AddDays(i))
                                .Where(d => ((1 << (int)d.DayOfWeek) & t.DayOfWeekMask!.Value) != 0)
                                .Select(d => d.Add(tod))
                            : Enumerable.Empty<DateTime>();

                foreach (var due in duesUtc)
                {
                    var key = $"{t.Id}|{due.Ticks}";
                    if (!keys.Add(key)) continue; // already scheduled in window

                    _db.ScheduledTasks.Add(new ScheduledTask
                    {
                        TaskTemplateId = t.Id,
                        DueAtUtc = due,
                        AssignedRole = t.AssignedRole,
                        Status = TaskStatusEnum.Pending
                    });
                    added++;
                }
            }

            if (added == 0) return 0;

            try
            {
                await _db.SaveChangesAsync();
                return added;
            }
            catch (DbUpdateException ex) when (ex.InnerException is SqlException { Number: 2601 or 2627 })
            {
                // If any duplicate slipped through, the transaction rolls back → treat as no-op
                return 0;
            }
        }


        public async Task<IReadOnlyList<ScheduledTaskTodayDto>> GetTodayAsync()
        {
            var start = DateTime.UtcNow.Date;
            var end = start.AddDays(1);
            var now = DateTime.UtcNow;

            return await _db.ScheduledTasks
                .Include(s => s.TaskTemplate)
                .Where(s => s.DueAtUtc >= start && s.DueAtUtc < end)
                .OrderBy(s => s.Status != Core.Enums.TaskStatus.Pending)
                .ThenBy(s => s.DueAtUtc)
                .Select(s => new ScheduledTaskTodayDto
                {
                    Id = s.Id,
                    TemplateId = s.TaskTemplateId,
                    DueAtUtc = s.DueAtUtc,
                    Status = s.Status.ToString(),
                    TemplateName = s.TaskTemplate.Name,
                    Role = s.AssignedRole.ToString(),
                    FormSchemaJson = s.TaskTemplate.FormSchemaJson,
                    IsOverdue = s.Status == Core.Enums.TaskStatus.Pending && s.DueAtUtc < now
                })
                .ToListAsync();
        }

        public async Task<IReadOnlyList<ScheduledTaskWindowDto>> GetScheduledAsync(DateTime? fromUtc, DateTime? toUtc)
        {
            var start = (fromUtc ?? DateTime.UtcNow.Date).ToUniversalTime();
            var end = (toUtc ?? start.AddDays(1)).ToUniversalTime();

            return await _db.ScheduledTasks
                .Where(s => s.DueAtUtc >= start && s.DueAtUtc < end)
                .OrderBy(s => s.DueAtUtc)
                .Select(s => new ScheduledTaskWindowDto
                {
                    Id = s.Id,
                    TaskTemplateId = s.TaskTemplateId,
                    DueAtUtc = s.DueAtUtc,
                    Status = s.Status.ToString()
                })
                .ToListAsync();
        }

        public async Task<IReadOnlyList<SchedulePreviewItemDto>> PreviewAsync(int days)
        {
            if (days < 1 || days > 31) throw new ArgumentOutOfRangeException(nameof(days));

            var startUtc = DateTime.UtcNow.Date;
            var endUtc = startUtc.AddDays(days);

            // Active templates
            var templates = await _db.TaskTemplates.AsNoTracking()
                .Where(t => t.IsActive)
                .ToListAsync();

            // What already exists in the window — use Ticks so Kind/Z never breaks equality
            var existing = await _db.ScheduledTasks.AsNoTracking()
                .Where(s => s.DueAtUtc >= startUtc && s.DueAtUtc < endUtc)
                .Select(s => new { s.TaskTemplateId, Ticks = s.DueAtUtc.Ticks })
                .ToListAsync();

            var existingKeys = new HashSet<string>(existing.Select(e => $"{e.TaskTemplateId}|{e.Ticks}"));

            var result = new List<SchedulePreviewItemDto>();

            foreach (var t in templates)
            {
                var tod = (t.TimeOfDay ?? new TimeOnly(9, 0)).ToTimeSpan();

                IEnumerable<DateTime> duesUtc = Enumerable.Empty<DateTime>();

                if (t.Frequency == TaskFrequency.Daily)
                {
                    duesUtc = Enumerable.Range(0, days)
                        .Select(i => startUtc.AddDays(i).Add(tod));
                }
                else if (t.Frequency == TaskFrequency.Weekly && t.DayOfWeekMask.HasValue)
                {
                    duesUtc = Enumerable.Range(0, days)
                        .Select(i => startUtc.AddDays(i))
                        .Where(d => ((1 << (int)d.DayOfWeek) & t.DayOfWeekMask!.Value) != 0)
                        .Select(d => d.Add(tod));
                }

                foreach (var dueUtc in duesUtc)
                {
                    var key = $"{t.Id}|{dueUtc.Ticks}";
                    result.Add(new SchedulePreviewItemDto
                    {
                        TemplateId = t.Id,
                        Name = t.Name,
                        DueAtUtc = dueUtc,
                        Exists = existingKeys.Contains(key)
                    });
                }
            }

            return result.OrderBy(r => r.DueAtUtc).ThenBy(r => r.TemplateId).ToList();
        }

        public async Task CompleteAsync(int taskId, string? note = null)
        {
            var task = await _db.ScheduledTasks.FirstOrDefaultAsync(s => s.Id == taskId);
            if (task == null) throw new KeyNotFoundException("Task not found");

            if (task.Status != TaskStatusEnum.Done)
            {
                task.Status = TaskStatusEnum.Done;
                // if your entity has these, uncomment:
                // task.CompletedAtUtc = DateTime.UtcNow;
                // task.Note = note;
                await _db.SaveChangesAsync();
            }
        }

    }
}
