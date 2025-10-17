using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class ChecklistRunSummaryDto
    {
        public int Id { get; set; }
        public string TemplateName { get; set; } = "";
        public DateTime StartedOn { get; set; }
        public DateTime? CompletedOn { get; set; }
        public string Status { get; set; } = "";
        public double? Score { get; set; }
        public string? CompanyName { get; set; }
    }
}
