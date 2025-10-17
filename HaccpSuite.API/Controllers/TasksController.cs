using HaccpSuite.API.Filters;
using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using TaskStatusEnum = HaccpSuite.Core.Enums.TaskStatus;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/tasks")]
    [DevImpersonate]
    [Authorize]
    public class TasksController : ControllerBase
    {
        private readonly ITaskSchedulerService _tasks;
        public TasksController(ITaskSchedulerService tasks) => _tasks = tasks;

        // POST: api/tasks/schedule?days=1
        [HttpPost("schedule")]
        [RequireRole(Role.Admin, Role.CompanyAdmin, Role.Verifier)]
        public async Task<IActionResult> Schedule([FromQuery] int days, [FromQuery] int? devUserId = null)
        {
            if (days < 1 || days > 31) return BadRequest("days must be 1–31");
            var added = await _tasks.ScheduleAsync(days);
            return Ok(new { added });
        }

        // GET: api/tasks/today?openOnly=true
        [HttpGet("today")]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<ActionResult<IEnumerable<ScheduledTaskTodayDto>>> Today(
            [FromQuery] bool openOnly = true,
            [FromQuery] int? devUserId = null)
        {
            var list = (await _tasks.GetTodayAsync()).ToList();

            if (openOnly)
            {
                var pendingName = nameof(TaskStatusEnum.Pending); // "Pending"
                list = list
                    .Where(x => string.Equals(x.Status, pendingName, StringComparison.OrdinalIgnoreCase))
                    .ToList();
            }

            return Ok(list);
        }

        // GET: api/tasks/scheduled?fromUtc=...&toUtc=...
        [HttpGet("scheduled")]
        [RequireRole(Role.Admin, Role.CompanyAdmin, Role.Verifier)]
        public async Task<ActionResult<IReadOnlyList<ScheduledTaskWindowDto>>> Scheduled(
            [FromQuery] DateTime? fromUtc = null,
            [FromQuery] DateTime? toUtc = null,
            [FromQuery] int? devUserId = null)
        {
            var start = (fromUtc ?? DateTime.UtcNow.Date).ToUniversalTime();
            var end = (toUtc ?? start.AddDays(1)).ToUniversalTime();
            return Ok(await _tasks.GetScheduledAsync(start, end));
        }

        // GET: api/tasks/schedule/preview?days=2
        [HttpGet("schedule/preview")]
        [RequireRole(Role.Admin, Role.CompanyAdmin, Role.Verifier)]
        public async Task<ActionResult<IReadOnlyList<SchedulePreviewItemDto>>> SchedulePreview(
            [FromQuery] int days = 1, [FromQuery] int? devUserId = null)
        {
            if (days < 1 || days > 31) return BadRequest("days must be 1–31");
            return Ok(await _tasks.PreviewAsync(days));
        }

        // POST: api/tasks/{id}/complete
        [HttpPost("{id:int}/complete")]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Complete(int id, [FromBody] string? note = null, [FromQuery] int? devUserId = null)
        {
            await _tasks.CompleteAsync(id, note);
            return NoContent();
        }
    }
}
