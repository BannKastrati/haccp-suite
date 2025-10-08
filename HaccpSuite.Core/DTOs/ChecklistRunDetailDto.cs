using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class ChecklistRunDetailDto
    {
        public int Id { get; set; }
        public int TemplateId { get; set; }
        public string TemplateName { get; set; } = "";
        public int? CompanyId { get; set; }
        public string Status { get; set; } = "";
        public DateTime StartedOn { get; set; }
        public DateTime? CompletedOn { get; set; }
        public List<ChecklistRunItemDto> Items { get; set; } = new();
    }
}
