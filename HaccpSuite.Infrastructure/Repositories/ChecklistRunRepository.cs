using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.Infrastructure.Repositories
{
    public class ChecklistRunRepository : IChecklistRunRepository
    {
        private readonly ApplicationDbContext _db;
        public ChecklistRunRepository(ApplicationDbContext db) => _db = db;

        public Task<ChecklistRun?> GetAsync(int id, CancellationToken ct = default)
            => _db.ChecklistRuns
                  .Include(r => r.Items.OrderBy(i => i.Order))
                  .FirstOrDefaultAsync(r => r.Id == id, ct);

        public async Task AddAsync(ChecklistRun run, CancellationToken ct = default)
        {
            _db.ChecklistRuns.Add(run);
            await _db.SaveChangesAsync(ct);
        }

        public async Task UpdateAsync(ChecklistRun run, CancellationToken ct = default)
        {
            _db.ChecklistRuns.Update(run);
            await _db.SaveChangesAsync(ct);
        }

        public async Task<(List<ChecklistRun> Items, int Total)> RecentPagedAsync( int page = 1, int pageSize = 20, CancellationToken ct = default)
        {
            page = Math.Max(1, page);
            pageSize = Math.Clamp(pageSize, 1, 100);

            var q = _db.ChecklistRuns
                       .OrderByDescending(r => r.StartedAtUtc)
                       .AsNoTracking();

            var total = await q.CountAsync(ct);
            var items = await q.Skip((page - 1) * pageSize)
                               .Take(pageSize)
                               .ToListAsync(ct);

            return (items, total);
        }

        [Obsolete("Use RecentPagedAsync(page, pageSize) instead.")]
        public async Task<List<ChecklistRun>> RecentAsync(int limit = 20, CancellationToken ct = default)
        {
            var (items, _) = await RecentPagedAsync(page: 1, pageSize: limit, ct);
            return items;
        }
    }
}
