using System;
using System.ComponentModel.DataAnnotations;
using HaccpSuite.Core.Enums;

namespace HaccpSuite.Core.Entities
{
    public class ChecklistTemplateItem
    {
        public int Id { get; set; }

        public int ChecklistTemplateId { get; set; }

        public int Order { get; set; }

        [MaxLength(500)]
        public string Text { get; set; } = "";

        [MaxLength(500)]
        public string? HelpText { get; set; }

        public ChecklistItemType Type { get; set; } = ChecklistItemType.Text;

        public bool Required { get; set; } = false;

        public double? MinValue { get; set; }
        public double? MaxValue { get; set; }

        [MaxLength(200)]
        public string? Unit { get; set; }

        public string? OptionsJson { get; set; }

        public DateTime CreatedOnUtc { get; set; } = DateTime.UtcNow;

        public ChecklistTemplate? Template { get; set; }
    }
}
