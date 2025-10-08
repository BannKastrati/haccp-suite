using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class HazardDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = null!;
        public string? Description { get; set; }
        public int CompanyId { get; set; }
        public string Type { get; set; } = null!;
        public int Severity { get; set; }      
        public int Likelihood { get; set; }    
    }
}
