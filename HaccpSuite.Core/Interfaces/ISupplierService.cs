using HaccpSuite.Core.DTOs.Suppliers;

namespace HaccpSuite.Core.Interfaces
{
    public interface ISupplierService
    {
        Task<IReadOnlyList<SupplierListItemDto>> ListAsync(string? search);
        Task<SupplierListItemDto> CreateAsync(SupplierCreateDto dto);
        Task<SupplierDetailDto?> GetDetailAsync(int id, CancellationToken ct = default);
        Task<SupplierListItemDto?> ApproveAsync(int supplierId, int? verifierUserId = null);
        Task<SupplierListItemDto?> RejectAsync(int supplierId, string? reason = null, int? verifierUserId = null);
        Task<SupplierListItemDto?> SetStatusAsync(int id, string status, CancellationToken ct = default);

    }
}
