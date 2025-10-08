using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.Infrastructure.Repositories
{
    public class InventoryRepository : IInventoryRepository
    {
        private readonly ApplicationDbContext _context;

        public InventoryRepository(ApplicationDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<InventoryItemDto>> GetAllAsync()
        {
            return await _context.InventoryItems
                .AsNoTracking()
                .Select(i => new InventoryItemDto
                {
                    Id = i.Id,
                    ProductName = i.ProductName,
                    BatchNumber = i.BatchNumber,
                    Quantity = i.Quantity,
                    Location = i.Location,
                    ExpirationDate = i.ExpirationDate,
                    DateReceived = i.DateReceived,
                    DateShipped = i.DateShipped
                })
                .ToListAsync();
        }

        public async Task<InventoryItemDto?> GetByIdAsync(int id)
        {
            var item = await _context.InventoryItems.FindAsync(id);
            if (item == null) return null;

            return new InventoryItemDto
            {
                Id = item.Id,
                ProductName = item.ProductName,
                BatchNumber = item.BatchNumber,
                Quantity = item.Quantity,
                Location = item.Location,
                ExpirationDate = item.ExpirationDate,
                DateReceived = item.DateReceived,
                DateShipped = item.DateShipped
            };
        }

        public async Task CreateAsync(InventoryItemDto dto)
        {
            var item = new InventoryItem
            {
                ProductName = dto.ProductName,
                BatchNumber = dto.BatchNumber,
                Quantity = dto.Quantity,
                Location = dto.Location,
                ExpirationDate = dto.ExpirationDate,
                DateReceived = dto.DateReceived,
                DateShipped = dto.DateShipped
            };
            _context.InventoryItems.Add(item);
            await _context.SaveChangesAsync();
        }

        public async Task UpdateAsync(InventoryItemDto dto)
        {
            var item = await _context.InventoryItems.FindAsync(dto.Id);
            if (item == null) return;

            item.ProductName = dto.ProductName;
            item.BatchNumber = dto.BatchNumber;
            item.Quantity = dto.Quantity;
            item.Location = dto.Location;
            item.ExpirationDate = dto.ExpirationDate;
            item.DateReceived = dto.DateReceived;
            item.DateShipped = dto.DateShipped;

            await _context.SaveChangesAsync();
        }

        public async Task DeleteAsync(int id)
        {
            var item = await _context.InventoryItems.FindAsync(id);
            if (item == null) return;

            _context.InventoryItems.Remove(item);
            await _context.SaveChangesAsync();
        }
    }
}
