using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using HaccpSuite.Core.Enums;

namespace HaccpSuite.Core.Entities
{
    public class ChecklistRun
    {
        public int Id { get; set; }

        public int? CompanyId { get; set; }
        public int ChecklistTemplateId { get; set; }

        [MaxLength(200)]
        public string Name { get; set; } = "";

        [MaxLength(2000)]
        public string? Description { get; set; }

        public ChecklistRunStatus Status { get; set; } = ChecklistRunStatus.Draft;

        public DateTime StartedAtUtc { get; set; } = DateTime.UtcNow;
        public DateTime? SubmittedAtUtc { get; set; }
        public int? SubmittedByUserId { get; set; }

        public Company? Company { get; set; }
        public ChecklistTemplate? Template { get; set; }

        public ICollection<ChecklistRunItem> Items { get; set; } = new List<ChecklistRunItem>();
    }
}
