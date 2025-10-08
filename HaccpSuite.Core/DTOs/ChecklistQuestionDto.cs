using HaccpSuite.Core.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class ChecklistQuestionDto
    {
        public int Id { get; set; }
        public int Order { get; set; }
        public ChecklistQuestionType Type { get; set; }
        public string Prompt { get; set; } = "";
        public string? HelpText { get; set; }
        public bool Required { get; set; }
        public double? Min { get; set; }
        public double? Max { get; set; }
        public string? Unit { get; set; }
        public string[] Options { get; set; } = Array.Empty<string>();
    }
}
