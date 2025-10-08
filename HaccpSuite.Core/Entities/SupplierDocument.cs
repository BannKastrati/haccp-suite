using System;
using HaccpSuite.Core.Enums;

namespace HaccpSuite.Core.Entities
{
    public class SupplierDocument
    {
        public int Id { get; set; }

        // Tenant + parent
        public int CompanyId { get; set; }

        public int SupplierId { get; set; }
        public Supplier Supplier { get; set; } = default!;

        public SupplierDocumentType Type { get; set; }
        public SupplierDocumentStatus Status { get; set; } = SupplierDocumentStatus.Uploaded;

        // Simple file handling for now (later: blob storage)
        public string FileUrl { get; set; } = default!;

        public int UploadedByUserId { get; set; }
        public DateTime UploadedAtUtc { get; set; }

        public int? VerifiedByUserId { get; set; }
        public DateTime? VerifiedAtUtc { get; set; }

        public DateTime? ExpiresOnUtc { get; set; }
        public string? Notes { get; set; }
    }
}
