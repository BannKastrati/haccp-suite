using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class ChecklistTemplateDetailDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = "";
        public string? Description { get; set; }
        public bool IsActive { get; set; }
        public int? CompanyId { get; set; }
        public DateTime CreatedOn { get; set; }
        public List<ChecklistTemplateItemDetailDto> Items { get; set; } = new();
    }
}
