using System.ComponentModel.DataAnnotations;
using HaccpSuite.Core.Enums;

namespace HaccpSuite.Core.Entities
{
    public class ChecklistQuestion
    {
        public int Id { get; set; }
        public int TemplateId { get; set; }
        public ChecklistTemplate Template { get; set; } = default!;

        public int Order { get; set; }
        public ChecklistQuestionType Type { get; set; }

        [MaxLength(400)] public string Prompt { get; set; } = "";
        [MaxLength(1000)] public string? HelpText { get; set; }
        public bool Required { get; set; }

        // Përdoren sipas tipit
        public double? Min { get; set; }
        public double? Max { get; set; }
        [MaxLength(50)] public string? Unit { get; set; }

        // Për Select/MultiSelect; (JSON ose CSV). Thjesht CSV për tani.
        public string? OptionsCsv { get; set; }
    }
}
