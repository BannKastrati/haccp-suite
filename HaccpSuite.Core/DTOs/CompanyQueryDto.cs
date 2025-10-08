using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class CompanyQueryDto
    {
        // Search term (frontend sends ?search=..., we map it here)
        public string? Search { get; set; } = null;

        // Legacy alias (still supported if someone uses ?q=...)
        public string? Q { get; set; } = null;

        // Paging
        public int Page { get; set; } = 1;
        public int PageSize { get; set; } = 10;

        // Optional filter by company type
        public int? TypeId { get; set; }

        // Sorting
        // "name" (default) or "type"
        public string? Sort { get; set; } = "name";
        public bool Desc { get; set; } = false;
    }
}

