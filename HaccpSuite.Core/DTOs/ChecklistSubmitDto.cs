using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class ChecklistSubmitDto
    {
        public List<ChecklistSubmitItemDto> Responses { get; set; } = new();
    }
}
