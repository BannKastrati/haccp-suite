using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;

namespace HaccpSuite.Infrastructure.Services
{
    public class TaskTemplateService : ITaskTemplateService
    {
        private readonly ApplicationDbContext _db;
        public TaskTemplateService(ApplicationDbContext db) => _db = db;

        private static readonly Expression<Func<TaskTemplate, TaskTemplateDto>> MapExpr = t => new TaskTemplateDto
        {
            Id = t.Id,
            Name = t.Name,
            Description = t.Description,
            Frequency = t.Frequency,
            TimeOfDay = t.TimeOfDay,
            DayOfWeekMask = t.DayOfWeekMask,
            AssignedRole = t.AssignedRole,
            FormSchemaJson = t.FormSchemaJson,
            CriticalLimitsJson = t.CriticalLimitsJson,
            IsActive = t.IsActive,
            CreatedAt = t.CreatedAt
        };

        public async Task<IReadOnlyList<TaskTemplateDto>> GetAllAsync() =>
            await _db.TaskTemplates
                .AsNoTracking()
                .OrderBy(t => t.Id)
                .Select(MapExpr)                 // <-- EF can translate this
                .ToListAsync();

        public async Task<TaskTemplateDto?> GetByIdAsync(int id) =>
            await _db.TaskTemplates
                .AsNoTracking()
                .Where(t => t.Id == id)
                .Select(MapExpr)                 // <-- EF can translate this
                .FirstOrDefaultAsync();

        public async Task<TaskTemplateDto> CreateAsync(TaskTemplateDto dto)
        {
            var e = new TaskTemplate
            {
                Name = dto.Name.Trim(),
                Description = dto.Description,
                Frequency = dto.Frequency,
                TimeOfDay = dto.TimeOfDay,
                DayOfWeekMask = dto.DayOfWeekMask,
                AssignedRole = dto.AssignedRole,
                FormSchemaJson = dto.FormSchemaJson ?? "{}",
                CriticalLimitsJson = dto.CriticalLimitsJson ?? "{}",
                IsActive = dto.IsActive
            };
            _db.TaskTemplates.Add(e);
            await _db.SaveChangesAsync();

            // Return the DTO (you can map with MapExpr.Compile() or just inline)
            return new TaskTemplateDto
            {
                Id = e.Id,
                Name = e.Name,
                Description = e.Description,
                Frequency = e.Frequency,
                TimeOfDay = e.TimeOfDay,
                DayOfWeekMask = e.DayOfWeekMask,
                AssignedRole = e.AssignedRole,
                FormSchemaJson = e.FormSchemaJson,
                CriticalLimitsJson = e.CriticalLimitsJson,
                IsActive = e.IsActive,
                CreatedAt = e.CreatedAt
            };
        }

        public async Task<TaskTemplateDto?> UpdateAsync(int id, TaskTemplateDto dto)
        {
            if (id != dto.Id) return null;
            var e = await _db.TaskTemplates.FirstOrDefaultAsync(x => x.Id == id);
            if (e is null) return null;

            e.Name = dto.Name.Trim();
            e.Description = dto.Description;
            e.Frequency = dto.Frequency;
            e.TimeOfDay = dto.TimeOfDay;
            e.DayOfWeekMask = dto.DayOfWeekMask;
            e.AssignedRole = dto.AssignedRole;
            e.FormSchemaJson = dto.FormSchemaJson ?? "{}";
            e.CriticalLimitsJson = dto.CriticalLimitsJson ?? "{}";
            e.IsActive = dto.IsActive;

            await _db.SaveChangesAsync();

            return await _db.TaskTemplates
                .AsNoTracking()
                .Where(t => t.Id == id)
                .Select(MapExpr)
                .FirstOrDefaultAsync();
        }

        public async Task<bool> DeleteAsync(int id)
        {
            var e = await _db.TaskTemplates.FindAsync(id);
            if (e is null) return false;
            _db.TaskTemplates.Remove(e);
            await _db.SaveChangesAsync();
            return true;
        }
    }
}
