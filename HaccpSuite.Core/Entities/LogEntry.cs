namespace HaccpSuite.Core.Entities
{
    public class LogEntry
    {
        public int Id { get; set; }

        public int? ScheduledTaskId { get; set; }         // null if ad-hoc
        public ScheduledTask? ScheduledTask { get; set; }

        public DateTime PerformedAtUtc { get; set; } = DateTime.UtcNow;

        public int PerformedByUserId { get; set; }        // FK to AppUser
        public AppUser? PerformedByUser { get; set; }

        public string DataJson { get; set; } = "{}";      // submitted values
        public string? Notes { get; set; }

        // (v1.1) Verification fields can be added later
        // public int? VerifiedByUserId { get; set; }
        // public DateTime? VerifiedAtUtc { get; set; }
    }
}
