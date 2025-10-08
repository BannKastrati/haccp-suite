using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.Infrastructure.Repositories
{
    public sealed class SupplierDocumentRepository : ISupplierDocumentRepository
    {
        private readonly ApplicationDbContext _db;

        public SupplierDocumentRepository(ApplicationDbContext db)
        {
            _db = db;
        }

        // Query bazë (service-i vendos AsNoTracking/Include sipas nevojës)
        public IQueryable<SupplierDocument> Query() => _db.SupplierDocuments;

        public async Task<SupplierDocument?> FindByIdAsync(int id, CancellationToken ct = default)
            => await _db.SupplierDocuments.FirstOrDefaultAsync(x => x.Id == id, ct);

        public async Task AddAsync(SupplierDocument entity, CancellationToken ct = default)
            => await _db.SupplierDocuments.AddAsync(entity, ct);

        public void Remove(SupplierDocument entity)
            => _db.SupplierDocuments.Remove(entity);

        public Task<int> SaveChangesAsync(CancellationToken ct = default)
            => _db.SaveChangesAsync(ct);

        public async Task<(List<SupplierDocument> Items, int Total)> PagedBySupplierAsync(
            int supplierId, int page, int pageSize, CancellationToken ct = default)
        {
            if (page < 1) page = 1;
            if (pageSize < 1) pageSize = 10;

            var q = _db.SupplierDocuments
                       .AsNoTracking()
                       .Where(d => d.SupplierId == supplierId)
                       .OrderByDescending(d => d.UploadedAtUtc);

            var total = await q.CountAsync(ct);
            var items = await q.Skip((page - 1) * pageSize)
                               .Take(pageSize)
                               .ToListAsync(ct);

            return (items, total);
        }
    }
}
