using System.Text.Json;
using HaccpSuite.API.Filters;
using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Enums;
using HaccpSuite.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TaskStatusEnum = HaccpSuite.Core.Enums.TaskStatus;


namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/logs")]
    [DevImpersonate]
    [Authorize]
    public class LogsController : ControllerBase
    {
        private readonly ApplicationDbContext _db;
        public LogsController(ApplicationDbContext db) => _db = db;

        // Create a log entry (Operators can do this)
        [HttpPost]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Create([FromBody] CreateLogEntryDto dto, [FromQuery] int? devUserId = null)
        {
            var userIdClaim = User.FindFirst(System.Security.Claims.ClaimTypes.NameIdentifier)?.Value;
            if (!int.TryParse(userIdClaim, out var userId))
                return StatusCode(401, new { error = "No user id in claims. Use ?devUserId=1|2|3 while testing." });

            ScheduledTask? task = null;
            if (dto.ScheduledTaskId.HasValue)
            {
                task = await _db.ScheduledTasks
                    .Include(s => s.TaskTemplate)
                    .FirstOrDefaultAsync(s => s.Id == dto.ScheduledTaskId.Value);
                if (task == null) return NotFound(new { error = "ScheduledTask not found" });

                task.Status = TaskStatusEnum.Done;
                task.CompletedAtUtc = DateTime.UtcNow;
            }

            var entry = new LogEntry
            {
                ScheduledTaskId = dto.ScheduledTaskId,
                PerformedByUserId = userId,
                DataJson = dto.Data is null ? "{}" : JsonSerializer.Serialize(dto.Data),
                Notes = dto.Notes
            };

            _db.LogEntries.Add(entry);
            await _db.SaveChangesAsync();

            // Return parsed data + friendly task info
            return Ok(new
            {
                entry.Id,
                entry.ScheduledTaskId,
                entry.PerformedAtUtc,
                entry.PerformedByUserId,
                Data = dto.Data, // echo the object you sent
                entry.Notes,
                ScheduledTask = task == null ? null : new
                {
                    task.Id,
                    Status = task.Status.ToString(),
                    task.DueAtUtc,
                    TemplateName = task.TaskTemplate.Name
                }
            });
        }


        // Optional: simple log list by date range
        [HttpGet]
        [RequireRole(Role.Verifier, Role.Admin)]
        public async Task<IActionResult> List([FromQuery] DateTime? from = null, [FromQuery] DateTime? to = null, [FromQuery] int? devUserId = null)
        {
            var start = (from ?? DateTime.UtcNow.Date);
            var end = (to ?? start.AddDays(1));
            var items = await _db.LogEntries
                .Include(l => l.ScheduledTask)
                .ThenInclude(s => s!.TaskTemplate)
                .Where(l => l.PerformedAtUtc >= start && l.PerformedAtUtc < end)
                .OrderByDescending(l => l.PerformedAtUtc)
                .ToListAsync();

            var result = items.Select(l => new
            {
                l.Id,
                l.PerformedAtUtc,
                l.PerformedByUserId,
                Data = JsonSerializer.Deserialize<object>(l.DataJson),
                l.Notes,
                ScheduledTask = l.ScheduledTask == null ? null : new
                {
                    l.ScheduledTask.Id,
                    Status = l.ScheduledTask.Status.ToString(),
                    l.ScheduledTask.DueAtUtc,
                    TemplateName = l.ScheduledTask.TaskTemplate.Name
                }
            });

            return Ok(result);
        }
    }
}
