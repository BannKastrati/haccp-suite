using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using System.Collections.Generic;
using HaccpSuite.Core.Entities;

namespace HaccpSuite.Core.Interfaces
{
    public interface ISupplierDocumentRepository
    {
        // Query bazë për compose me Include/Where nga service
        IQueryable<SupplierDocument> Query();

        // CRUD minimale
        Task<SupplierDocument?> FindByIdAsync(int id, CancellationToken ct = default);
        Task AddAsync(SupplierDocument entity, CancellationToken ct = default);
        void Remove(SupplierDocument entity);
        Task<int> SaveChangesAsync(CancellationToken ct = default);

        // Metoda jote ekzistuese – e mbajmë si convenience
        Task<(List<SupplierDocument> Items, int Total)> PagedBySupplierAsync(
            int supplierId, int page, int pageSize, CancellationToken ct = default);
    }
}
