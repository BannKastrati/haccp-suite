using HaccpSuite.Core.Enums;
using TaskStatusEnum = HaccpSuite.Core.Enums.TaskStatus;   // <-- add this alias

namespace HaccpSuite.Core.Entities
{
    public class ScheduledTask
    {
        public int Id { get; set; }

        public int TaskTemplateId { get; set; }
        public TaskTemplate TaskTemplate { get; set; } = default!;

        public DateTime DueAtUtc { get; set; }
        public Role AssignedRole { get; set; }

        public TaskStatusEnum Status { get; set; } = TaskStatusEnum.Pending;
        public DateTime GeneratedAtUtc { get; set; } = DateTime.UtcNow;
        public DateTime? CompletedAtUtc { get; set; }
    }
}
