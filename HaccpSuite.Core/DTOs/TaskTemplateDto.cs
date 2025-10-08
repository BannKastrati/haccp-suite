// TaskTemplateDto.cs
using HaccpSuite.Core.Enums;

namespace HaccpSuite.Core.DTOs
{
    public class TaskTemplateDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = "";
        public string? Description { get; set; }
        public TaskFrequency Frequency { get; set; }  // Daily/Weekly
        public TimeOnly? TimeOfDay { get; set; }
        public int? DayOfWeekMask { get; set; }       // weekly
        public Role AssignedRole { get; set; }
        public string? FormSchemaJson { get; set; } = "{}";
        public string? CriticalLimitsJson { get; set; } = "{}";
        public bool IsActive { get; set; } = true;
        public DateTime CreatedAt { get; set; }
    }
}
