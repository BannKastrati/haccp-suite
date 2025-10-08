using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class ChecklistSubmitItemDto
    {
        public int QuestionId { get; set; }
        public string? Value { get; set; }
        public string? Note { get; set; }
        public string? PhotoUrl { get; set; }
        public bool? IsCompliant { get; set; }
    }
}
