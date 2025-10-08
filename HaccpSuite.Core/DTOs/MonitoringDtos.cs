using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs
{
    public class CreateTaskTemplateDto
    {
        public int? CompanyId { get; set; }
        public string Name { get; set; } = default!;
        public string? Description { get; set; }
        public string Frequency { get; set; } = "Daily";  // Daily/Weekly/Monthly
        public string? TimeOfDay { get; set; }            // "HH:mm", e.g. "09:00"
        public int? DayOfWeekMask { get; set; }           // weekly bitmask (Sun=1<<0 ... Sat=1<<6)
        public string FormSchemaJson { get; set; } = "{}";
        public string? CriticalLimitsJson { get; set; }
        public string AssignedRole { get; set; } = "Operator";
        public bool IsActive { get; set; } = true;
    }

    public class CreateLogEntryDto
    {
        public int? ScheduledTaskId { get; set; }   // optional
        public object? Data { get; set; }           // any shape -> will be serialized
        public string? Notes { get; set; }
    }
}

