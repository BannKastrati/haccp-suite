using System;

namespace HaccpSuite.Core.Entities
{
    public class Notification
    {
        public int Id { get; set; }

        // Kujt i shkon njoftimi
        public int UserId { get; set; }

        // Përmbajtja
        public string Title { get; set; } = "";
        public string Message { get; set; } = "";

        // Klasifikim
        public NotificationType Type { get; set; } = NotificationType.Info;

        // Lidhje opsionale me entitete të tjera (p.sh. Supplier 123)
        public string? RelatedEntityType { get; set; } // "Supplier", "ChecklistRun", ...
        public int? RelatedEntityId { get; set; }

        // Gjendja
        public bool IsRead { get; set; } = false;

        // Timestamps
        public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
        public DateTime? ReadAtUtc { get; set; }
    }

    public enum NotificationType
    {
        Info = 0,
        Success = 1,
        Warning = 2,
        Error = 3,
        Action = 4
    }
}
