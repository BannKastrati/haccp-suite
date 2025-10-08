using HaccpSuite.Core.Enums;

namespace HaccpSuite.Core.Entities
{
    public class TaskTemplate
    {
        public int Id { get; set; }
        public int? CompanyId { get; set; }      // optional: scope to a company
        public string Name { get; set; } = default!;
        public string? Description { get; set; }

        public TaskFrequency Frequency { get; set; } = TaskFrequency.Daily;

        // For Daily/Weekly scheduling (simple MVP approach)
        public TimeOnly? TimeOfDay { get; set; }       // e.g., 09:00
        public int? DayOfWeekMask { get; set; }        // weekly: bit mask of System.DayOfWeek (0-6). null for Daily/Monthly

        // Form definition & optional limits
        public string FormSchemaJson { get; set; } = "{}";    // JSON describing fields
        public string? CriticalLimitsJson { get; set; }       // JSON of limits per field

        public Role AssignedRole { get; set; } = Role.Operator;  // who performs the check
        public bool IsActive { get; set; } = true;

        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}
