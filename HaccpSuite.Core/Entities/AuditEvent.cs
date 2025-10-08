using System;

namespace HaccpSuite.Core.Entities
{
    public sealed class AuditEvent
    {
        public int Id { get; set; }

        // Tenant fence
        public int? CompanyId { get; set; }

        // Who
        public int? UserId { get; set; }
        public string? UserDisplay { get; set; }

        // What
        public string Action { get; set; } = "";        // e.g. "DocumentUploaded", "DocumentVerified"
        public string EntityType { get; set; } = "";    // e.g. "SupplierDocument"
        public int? EntityId { get; set; }

        // Extra
        public string? DataJson { get; set; }           // small JSON payload (notes, previous/new status, file url, etc.)
        public string? Ip { get; set; }

        // When
        public DateTime CreatedAtUtc { get; set; }
    }
}
