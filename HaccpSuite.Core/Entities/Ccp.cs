using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.Entities
{
    public class Ccp
    {
        public int Id { get; set; }
        public string Name { get; set; } = null!;
        public string? Description { get; set; }
        public string? MonitoringProcedure { get; set; }
        public string? CorrectiveAction { get; set; }
        public string? CriticalLimit { get; set; }

        // Relationship to Hazard
        public int? HazardId { get; set; }
        public Hazard? Hazard { get; set; }

        // Relationship to Company
        public int? CompanyId { get; set; }
        public Company? Company { get; set; }
        public DateTime CreatedOn { get; set; } = DateTime.UtcNow;
    }
}
