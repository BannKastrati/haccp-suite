using System;
using System.Collections.Generic;
using HaccpSuite.Core.Enums;

namespace HaccpSuite.Core.Entities
{
    public class Supplier
    {
        public int Id { get; set; }

        // Tenant key
        public int CompanyId { get; set; }
        public Company Company { get; set; } = default!;

        public string Name { get; set; } = default!;
        public string? ContactName { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? Address { get; set; }

        public SupplierApprovalStatus ApprovalStatus { get; set; } = SupplierApprovalStatus.Pending;
        public DateTime? ApprovedOnUtc { get; set; }
        public string? Notes { get; set; }
        public DateTime CreatedOnUtc { get; set; }

        public ICollection<SupplierItem> Items { get; set; } = new List<SupplierItem>();
        public ICollection<SupplierDocument> Documents { get; set; } = new List<SupplierDocument>();
    }
}
