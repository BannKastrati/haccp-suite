using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;
using HaccpSuite.Core.Auth;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;
using Microsoft.AspNetCore.Http;

namespace HaccpSuite.Infrastructure.Services
{
    public sealed class AuditService : IAuditService
    {
        private readonly ApplicationDbContext _db;
        private readonly IUserContext _user;
        private readonly TimeProvider _time;
        private readonly IHttpContextAccessor _http;

        public AuditService(ApplicationDbContext db, IUserContext user, TimeProvider time, IHttpContextAccessor http)
        {
            _db = db;
            _user = user;
            _time = time;
            _http = http;
        }

        public async Task RecordAsync(string action, string entityType, int? entityId, object? data = null, CancellationToken ct = default)
        {
            var json = data is null ? null : JsonSerializer.Serialize(data);
            var ip = _http.HttpContext?.Connection?.RemoteIpAddress?.ToString();

            var ev = new AuditEvent
            {
                CompanyId = _user.CompanyId,
                UserId = _user.UserId,
                UserDisplay = _user.UserId?.ToString(),
                Action = action,
                EntityType = entityType,
                EntityId = entityId,
                DataJson = json,
                Ip = ip,
                CreatedAtUtc = _time.GetUtcNow().UtcDateTime
            };

            _db.AuditEvents.Add(ev);
            await _db.SaveChangesAsync(ct);
        }

        public Task DocumentUploadedAsync(int docId, int supplierId, object? data = null, CancellationToken ct = default)
            => RecordAsync("DocumentUploaded", "SupplierDocument", docId, new { supplierId, data }, ct);

        public Task DocumentVerifiedAsync(int docId, int verifierUserId, object? data = null, CancellationToken ct = default)
            => RecordAsync("DocumentVerified", "SupplierDocument", docId, new { verifierUserId, data }, ct);

        public Task DocumentRejectedAsync(int docId, int verifierUserId, object? data = null, CancellationToken ct = default)
            => RecordAsync("DocumentRejected", "SupplierDocument", docId, new { verifierUserId, data }, ct);

        public Task DocumentDeletedAsync(int docId, int? byUserId = null, object? data = null, CancellationToken ct = default)
            => RecordAsync("DocumentDeleted", "SupplierDocument", docId, new { byUserId, data }, ct);

        public Task SupplierStatusChangedAsync(int supplierId, string from, string to, object? data = null, CancellationToken ct = default)
            => RecordAsync("SupplierStatusChanged", "Supplier", supplierId, new { from, to, data }, ct);

        public Task TaskCompletedAsync(int taskId, int? byUserId = null, object? data = null, CancellationToken ct = default)
            => RecordAsync("TaskCompleted", "Task", taskId, new { byUserId, data }, ct);
    }
}
