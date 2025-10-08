using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class DashboardDtos
    {
        public sealed class MonthlyPointDto
        {
            public string Key { get; set; } = "";   // "2025-01"
            public string Label { get; set; } = ""; // "Jan"
            public int Hazards { get; set; }
            public int Ccps { get; set; }
        }

        public sealed class SeveritySliceDto
        {
            public string Name { get; set; } = "";  // Low | Medium | High | Critical
            public int Value { get; set; }
        }

    }
}
