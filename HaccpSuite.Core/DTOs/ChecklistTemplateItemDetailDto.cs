using HaccpSuite.Core.Enums;

namespace HaccpSuite.Core.DTOs
{
    public class ChecklistTemplateItemDetailDto
    {
        public int Id { get; set; }
        public int Order { get; set; }
        public string Text { get; set; } = "";
        public ChecklistItemType Type { get; set; }
        public bool IsRequired { get; set; }
        public double? MinValue { get; set; }
        public double? MaxValue { get; set; }
        public string[]? Options { get; set; }
    }
}
