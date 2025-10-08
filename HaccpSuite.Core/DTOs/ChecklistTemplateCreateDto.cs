using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class ChecklistTemplateCreateDto
    {
        public string Name { get; set; } = "";
        public string? Description { get; set; }
        public bool IsActive { get; set; } = true;
        public int? CompanyId { get; set; }
        public List<ChecklistTemplateItemDto> Items { get; set; } = new();
    }
}
