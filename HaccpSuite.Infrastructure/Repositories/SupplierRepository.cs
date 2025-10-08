using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.Infrastructure.Repositories
{
    public class SupplierRepository : ISupplierRepository
    {
        private readonly ApplicationDbContext _db;
        public SupplierRepository(ApplicationDbContext db) => _db = db;

        public IQueryable<Supplier> Query() =>
            _db.Suppliers.AsNoTracking()
                .Include(s => s.Items)
                .Include(s => s.Documents);

        public Task<Supplier?> FindByIdAsync(int id) =>
            _db.Suppliers.FirstOrDefaultAsync(s => s.Id == id);

        public async Task AddAsync(Supplier supplier)
        {
            await _db.Suppliers.AddAsync(supplier);
        }

        public Task SaveChangesAsync() => _db.SaveChangesAsync();
    }
}
