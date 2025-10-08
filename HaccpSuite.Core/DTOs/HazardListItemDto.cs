using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class HazardListItemDto
    {
        public int Id { get; set; }
        public string? Name { get; set; }
        public string? Type { get; set; }
        public string? Description { get; set; }
        public int Severity { get; set; }
        public int Likelihood { get; set; }
        public int RiskScore => Severity * Likelihood;
    }
}
