// ScheduledTaskTodayDto.cs
namespace HaccpSuite.Core.DTOs
{
    public class ScheduledTaskTodayDto
    {
        public int Id { get; set; }
        public int TemplateId { get; set; }
        public DateTime DueAtUtc { get; set; }
        public string Status { get; set; } = "";
        public string TemplateName { get; set; } = "";
        public string Role { get; set; } = "";
        public string? FormSchemaJson { get; set; }
        public bool IsOverdue { get; set; }
    }
}
