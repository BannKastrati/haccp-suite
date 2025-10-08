using HaccpSuite.Core.Entities;

namespace HaccpSuite.Core.Interfaces
{
    public interface IChecklistRunRepository
    {
        Task<ChecklistRun?> GetAsync(int id, CancellationToken ct = default);
        Task AddAsync(ChecklistRun run, CancellationToken ct = default);
        Task UpdateAsync(ChecklistRun run, CancellationToken ct = default);
        Task<(List<ChecklistRun> Items, int Total)> RecentPagedAsync(
            int page = 1, int pageSize = 20, CancellationToken ct = default);
        Task<List<ChecklistRun>> RecentAsync(int limit = 20, CancellationToken ct = default);
    }
}
