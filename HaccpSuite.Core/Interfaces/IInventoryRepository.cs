using HaccpSuite.Core.DTOs;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace HaccpSuite.Core.Interfaces
{
    public interface IInventoryRepository
    {
        Task<IEnumerable<InventoryItemDto>> GetAllAsync();
        Task<InventoryItemDto?> GetByIdAsync(int id);
        Task CreateAsync(InventoryItemDto itemDto);
        Task UpdateAsync(InventoryItemDto itemDto);
        Task DeleteAsync(int id);
    }
}
