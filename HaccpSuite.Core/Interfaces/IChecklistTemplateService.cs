using HaccpSuite.Core.DTOs;

namespace HaccpSuite.Core.Interfaces
{
    public interface IChecklistTemplateService
    {
        Task<ChecklistTemplateDetailDto?> GetAsync(int id, CancellationToken ct = default);
        Task<int> CreateAsync(ChecklistTemplateCreateDto dto, CancellationToken ct = default);
        Task UpdateAsync(int id, ChecklistTemplateUpdateDto dto, CancellationToken ct = default);
        Task DeleteAsync(int id, CancellationToken ct = default);
    }
}
