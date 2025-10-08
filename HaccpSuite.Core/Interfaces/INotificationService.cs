using HaccpSuite.Core.DTOs;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace HaccpSuite.Core.Interfaces
{
    public interface INotificationService
    {
        Task<NotificationDto> CreateAsync(CreateNotificationRequest req);
        Task<IReadOnlyList<NotificationDto>> GetMineAsync(int userId, bool unreadOnly);
        Task<int> GetUnreadCountAsync(int userId);
        Task<bool> MarkAsReadAsync(int id, int userId);
        Task MarkAllReadAsync(int userId);
    }
}
