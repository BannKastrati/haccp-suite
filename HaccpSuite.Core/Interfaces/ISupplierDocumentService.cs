using HaccpSuite.Core.DTOs.Suppliers;
using HaccpSuite.Core.Enums;

namespace HaccpSuite.Core.Interfaces
{
    public interface ISupplierDocumentService
    {
        Task<(List<SupplierDocumentSummaryDto> Items, int Total)> ListPagedAsync(
            int supplierId, int page, int pageSize, CancellationToken ct = default);

        Task<SupplierDocumentDto?> GetAsync(int id, CancellationToken ct = default);

        Task<SupplierDocumentDto> UploadAsync(
            int supplierId,
            SupplierDocumentUploadDto dto,
            CancellationToken ct = default);

        Task<bool> DeleteAsync(int id, CancellationToken ct = default);

        Task<SupplierDocumentDto?> SetStatusAsync(int documentId, SupplierDocumentStatus status, string? notes, CancellationToken ct = default);
    }
}
