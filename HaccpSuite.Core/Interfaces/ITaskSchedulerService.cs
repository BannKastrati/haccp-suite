// ITaskSchedulerService.cs
using HaccpSuite.Core.DTOs;

namespace HaccpSuite.Core.Interfaces
{
    public interface ITaskSchedulerService
    {
        Task<int> ScheduleAsync(int days);
        Task<IReadOnlyList<ScheduledTaskTodayDto>> GetTodayAsync();
        Task<IReadOnlyList<ScheduledTaskWindowDto>> GetScheduledAsync(DateTime? fromUtc, DateTime? toUtc);
        Task<IReadOnlyList<SchedulePreviewItemDto>> PreviewAsync(int days);
        Task CompleteAsync(int taskId, string? note = null);

    }
}
