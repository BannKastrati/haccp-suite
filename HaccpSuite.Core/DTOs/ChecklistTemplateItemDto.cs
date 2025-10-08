using HaccpSuite.Core.Enums;

namespace HaccpSuite.Core.DTOs
{
    public class ChecklistTemplateItemDto
    {
        public int Id { get; set; }
        public int Order { get; set; }
        public string Text { get; set; } = "";
        public ChecklistItemType Type { get; set; } = ChecklistItemType.YesNo;
        public bool Required { get; set; }
        public string? Unit { get; set; }
        public double? MinValue { get; set; }
        public double? MaxValue { get; set; }
    }
}
