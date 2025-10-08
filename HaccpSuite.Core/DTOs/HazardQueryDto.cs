using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class HazardQueryDto
    {
        public string? Q { get; set; } = null;
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 10;
        // sort by: "name", "risk" (default), "severity", "likelihood"
        public string? Sort { get; set; } = "risk";
        public bool Desc { get; set; } = true;
    }
}
