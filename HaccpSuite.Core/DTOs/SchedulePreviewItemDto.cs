// SchedulePreviewItemDto.cs
namespace HaccpSuite.Core.DTOs
{
    public class SchedulePreviewItemDto
    {
        public int TemplateId { get; set; }
        public string Name { get; set; } = "";
        public DateTime DueAtUtc { get; set; }
        public bool Exists { get; set; }
    }
}
