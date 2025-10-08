using HaccpSuite.Core.Entities;
using System.Linq.Expressions;

namespace HaccpSuite.Core.Interfaces
{
    public interface IChecklistTemplateRepository
    {
        IQueryable<ChecklistTemplate> Query();
        Task<ChecklistTemplate?> GetAsync(int id, CancellationToken ct = default);
        Task AddAsync(ChecklistTemplate entity, CancellationToken ct = default);
        Task UpdateAsync(ChecklistTemplate entity, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }
}
