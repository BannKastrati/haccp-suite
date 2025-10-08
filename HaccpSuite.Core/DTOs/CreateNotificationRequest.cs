using HaccpSuite.Core.Entities;

namespace HaccpSuite.Core.DTOs
{
    public class CreateNotificationRequest
    {
        public int UserId { get; set; }
        public string Title { get; set; } = "";
        public string Message { get; set; } = "";
        public NotificationType Type { get; set; } = NotificationType.Info;
        public string? RelatedEntityType { get; set; }
        public int? RelatedEntityId { get; set; }
    }
}
