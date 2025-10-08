using HaccpSuite.Core.Entities;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.Core.Interfaces
{
    public interface ISupplierRepository
    {
        IQueryable<Supplier> Query();                  // AsNoTracking për listim në service
        Task<Supplier?> FindByIdAsync(int id);
        Task AddAsync(Supplier supplier);
        Task SaveChangesAsync();
    }
}
