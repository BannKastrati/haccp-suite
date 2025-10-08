using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Interfaces;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace HaccpSuite.Infrastructure.Services
{
    public class InventoryService : IInventoryService
    {
        private readonly IInventoryRepository _repo;

        public InventoryService(IInventoryRepository repo)
        {
            _repo = repo;
        }

        public Task<IEnumerable<InventoryItemDto>> GetAllAsync()
            => _repo.GetAllAsync();

        public Task<InventoryItemDto?> GetByIdAsync(int id)
            => _repo.GetByIdAsync(id);

        public Task CreateAsync(InventoryItemDto itemDto)
            => _repo.CreateAsync(itemDto);

        public Task UpdateAsync(InventoryItemDto itemDto)
            => _repo.UpdateAsync(itemDto);

        public Task DeleteAsync(int id)
            => _repo.DeleteAsync(id);
    }
}
