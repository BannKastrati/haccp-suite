using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.Infrastructure.Services
{
    public class NotificationService : INotificationService
    {
        private readonly ApplicationDbContext _db;

        public NotificationService(ApplicationDbContext db)
        {
            _db = db;
        }

        public async Task<NotificationDto> CreateAsync(CreateNotificationRequest req)
        {
            var n = new Notification
            {
                UserId = req.UserId,
                Title = req.Title,
                Message = req.Message,
                Type = req.Type,
                RelatedEntityType = req.RelatedEntityType,
                RelatedEntityId = req.RelatedEntityId,
                CreatedAtUtc = DateTime.UtcNow
            };
            _db.Notifications.Add(n);
            await _db.SaveChangesAsync();

            return ToDto(n);
        }

        public async Task<IReadOnlyList<NotificationDto>> GetMineAsync(int userId, bool unreadOnly)
        {
            var q = _db.Notifications
                .AsNoTracking()
                .Where(x => x.UserId == userId);

            if (unreadOnly) q = q.Where(x => !x.IsRead);

            var list = await q
                .OrderByDescending(x => x.CreatedAtUtc)
                .Take(100)
                .Select(x => new NotificationDto
                {
                    Id = x.Id,
                    UserId = x.UserId,
                    Title = x.Title,
                    Message = x.Message,
                    Type = x.Type,
                    RelatedEntityType = x.RelatedEntityType,
                    RelatedEntityId = x.RelatedEntityId,
                    IsRead = x.IsRead,
                    CreatedAtUtc = x.CreatedAtUtc,
                    ReadAtUtc = x.ReadAtUtc
                })
                .ToListAsync();

            return list;
        }

        public async Task<int> GetUnreadCountAsync(int userId)
        {
            return await _db.Notifications
                .AsNoTracking()
                .Where(x => x.UserId == userId && !x.IsRead)
                .CountAsync();
        }

        public async Task<bool> MarkAsReadAsync(int id, int userId)
        {
            var n = await _db.Notifications.FirstOrDefaultAsync(x => x.Id == id && x.UserId == userId);
            if (n == null) return false;

            if (!n.IsRead)
            {
                n.IsRead = true;
                n.ReadAtUtc = DateTime.UtcNow;
                await _db.SaveChangesAsync();
            }
            return true;
        }

        public async Task MarkAllReadAsync(int userId)
        {
            var unread = await _db.Notifications
                .Where(n => n.UserId == userId && !n.IsRead)
                .ToListAsync();

            if (unread.Count == 0) return;

            var now = DateTime.UtcNow;
            foreach (var n in unread)
            {
                n.IsRead = true;
                n.ReadAtUtc = now;
            }
            await _db.SaveChangesAsync();
        }

        private static NotificationDto ToDto(Notification x) => new NotificationDto
        {
            Id = x.Id,
            UserId = x.UserId,
            Title = x.Title,
            Message = x.Message,
            Type = x.Type,
            RelatedEntityType = x.RelatedEntityType,
            RelatedEntityId = x.RelatedEntityId,
            IsRead = x.IsRead,
            CreatedAtUtc = x.CreatedAtUtc,
            ReadAtUtc = x.ReadAtUtc
        };
    }
}
