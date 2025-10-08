using System.Threading;
using System.Threading.Tasks;

namespace HaccpSuite.Core.Interfaces
{
    public interface IAuditService
    {
        Task RecordAsync(string action, string entityType, int? entityId, object? data = null, CancellationToken ct = default);

        // Convenience helpers
        Task DocumentUploadedAsync(int docId, int supplierId, object? data = null, CancellationToken ct = default);
        Task DocumentVerifiedAsync(int docId, int verifierUserId, object? data = null, CancellationToken ct = default);
        Task DocumentRejectedAsync(int docId, int verifierUserId, object? data = null, CancellationToken ct = default);
        Task DocumentDeletedAsync(int docId, int? byUserId = null, object? data = null, CancellationToken ct = default);
        Task SupplierStatusChangedAsync(int supplierId, string from, string to, object? data = null, CancellationToken ct = default);
        Task TaskCompletedAsync(int taskId, int? byUserId = null, object? data = null, CancellationToken ct = default);
    }
}
