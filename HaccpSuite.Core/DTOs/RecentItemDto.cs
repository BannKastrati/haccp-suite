using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class RecentItemDto
    {
        public string Type { get; set; } = string.Empty; // "Hazard" | "CCP" | "Company"
        public int Id { get; set; }
        public string Title { get; set; } = string.Empty; // Name/title to display
        public DateTime When { get; set; }                // CreatedOn
        public string? By { get; set; }                   // optional (creator); null if unknown
    }
}
