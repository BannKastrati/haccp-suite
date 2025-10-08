// ITaskTemplateService.cs
using HaccpSuite.Core.DTOs;

namespace HaccpSuite.Core.Interfaces
{
    public interface ITaskTemplateService
    {
        Task<IReadOnlyList<TaskTemplateDto>> GetAllAsync();
        Task<TaskTemplateDto?> GetByIdAsync(int id);
        Task<TaskTemplateDto> CreateAsync(TaskTemplateDto dto);
        Task<TaskTemplateDto?> UpdateAsync(int id, TaskTemplateDto dto);
        Task<bool> DeleteAsync(int id);
    }
}
