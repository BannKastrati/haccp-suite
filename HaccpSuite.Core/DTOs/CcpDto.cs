using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class CcpDto
    {
        public int Id { get; set; }

        public string Name { get; set; } = null!;

        public string? Description { get; set; }

        public string? MonitoringProcedure { get; set; }

        public string? CorrectiveAction { get; set; }

        public string? CriticalLimit { get; set; }

        public int? HazardId { get; set; } // foreign key

        public string? HazardName { get; set; } // for display purposes
        public int? CompanyId { get; set; }
    }
}
