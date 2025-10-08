// ScheduledTaskWindowDto.cs
namespace HaccpSuite.Core.DTOs
{
    public class ScheduledTaskWindowDto
    {
        public int Id { get; set; }
        public int TaskTemplateId { get; set; }
        public DateTime DueAtUtc { get; set; }
        public string Status { get; set; } = "";
    }
}
