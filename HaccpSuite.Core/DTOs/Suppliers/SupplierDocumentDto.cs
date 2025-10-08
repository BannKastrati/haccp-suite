using System;

namespace HaccpSuite.Core.DTOs.Suppliers
{
    public class SupplierDocumentDto
    {
        public int Id { get; set; }
        public string Type { get; set; } = "";     
        public string Status { get; set; } = "";
        public string FileUrl { get; set; } = "";

        public DateTime UploadedAtUtc { get; set; }
        public int UploadedByUserId { get; set; }

        public int? VerifiedByUserId { get; set; }
        public DateTime? VerifiedAtUtc { get; set; }

        public DateTime? ExpiresOnUtc { get; set; }
        public string? Notes { get; set; }
    }
}