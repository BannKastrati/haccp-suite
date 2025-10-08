using HaccpSuite.Core.DTOs;

namespace HaccpSuite.Core.Interfaces
{
    public interface IChecklistRunService
    {
        Task<ChecklistRunDetailDto?> GetAsync(int id);
        Task<ChecklistRunSummaryDto[]> RecentAsync(int limit = 20);
        Task<int> StartAsync(ChecklistRunStartDto dto);
        Task SubmitAsync(int runId, ChecklistSubmitDto dto);
    }
}
