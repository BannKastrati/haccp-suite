using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.Infrastructure.Repositories
{
    public class ChecklistTemplateRepository : IChecklistTemplateRepository
    {
        private readonly ApplicationDbContext _db;
        public ChecklistTemplateRepository(ApplicationDbContext db) => _db = db;

        public IQueryable<ChecklistTemplate> Query()
            => _db.ChecklistTemplates.AsQueryable();

        public async Task<ChecklistTemplate?> GetAsync(int id, CancellationToken ct = default)
        {
            var tpl = await _db.ChecklistTemplates
                .Include(t => t.Items)
                .FirstOrDefaultAsync(t => t.Id == id, ct);

            if (tpl != null)
                tpl.Items = tpl.Items.OrderBy(i => i.Order).ToList();

            return tpl;
        }

        public async Task AddAsync(ChecklistTemplate entity, CancellationToken ct = default)
        {
            await _db.ChecklistTemplates.AddAsync(entity, ct);
            await _db.SaveChangesAsync(ct);
        }

        public async Task UpdateAsync(ChecklistTemplate entity, CancellationToken ct = default)
        {
            _db.ChecklistTemplates.Update(entity);
            await _db.SaveChangesAsync(ct);
        }

        public async Task DeleteAsync(int id, CancellationToken ct = default)
        {
            var e = await _db.ChecklistTemplates.FirstOrDefaultAsync(x => x.Id == id, ct);
            if (e == null) return;
            _db.ChecklistTemplates.Remove(e);
            await _db.SaveChangesAsync(ct);
        }
    }
}
