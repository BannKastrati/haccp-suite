using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;                 // NEW
using HaccpSuite.Infrastructure.Data;                // NEW

using HaccpSuite.API.Filters;
using HaccpSuite.Core.Auth;
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.DTOs;

using System.Globalization;
using System.Text.Json;
using System.Security.Claims;
using System.Linq;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [DevImpersonate]
    [Authorize]
    public class ChecklistRunsController : ControllerBase
    {
        private readonly IChecklistRunRepository _runs;
        private readonly IChecklistTemplateRepository _templates;
        private readonly IUserContext _user;
        private readonly ApplicationDbContext _db; // NEW

        public ChecklistRunsController(
            IChecklistRunRepository runs,
            IChecklistTemplateRepository templates,
            IUserContext user,
            ApplicationDbContext db) // NEW
        {
            _runs = runs;
            _templates = templates;
            _user = user;
            _db = db; // NEW
        }

        // POST: api/checklistruns/start
        // Minimal: requires TemplateId; CompanyId merret nga template nëse mungon në DTO.
        [HttpPost("start")]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Start([FromBody] ChecklistRunStartDto dto, CancellationToken ct)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            if (dto == null) return BadRequest("Body required.");
            if (dto.TemplateId <= 0) return BadRequest("TemplateId is required.");

            var tpl = await _templates.GetAsync(dto.TemplateId, ct);
            if (tpl == null) return NotFound("Template not found.");

            var run = new ChecklistRun
            {
                // fallback te company e template-it nëse DTO nuk e ka
                CompanyId = (dto.GetType().GetProperty("CompanyId")?.GetValue(dto) as int?) ?? tpl.CompanyId,
                ChecklistTemplateId = tpl.Id,
                Name = tpl.Name,
                Description = tpl.Description,
                Status = ChecklistRunStatus.Draft,
                StartedAtUtc = DateTime.UtcNow,
                SubmittedAtUtc = null,
                SubmittedByUserId = null
            };

            // Kopjo vetëm fushat e sigurta tek RunItem
            foreach (var ti in (tpl.Items ?? new List<ChecklistTemplateItem>()).OrderBy(i => i.Order))
            {
                var ri = new ChecklistRunItem
                {
                    ChecklistTemplateItemId = ti.Id,
                    Order = ti.Order,
                    Text = ti.Text ?? string.Empty
                };
                run.Items.Add(ri);
            }

            await _runs.AddAsync(run, ct);
            return CreatedAtAction(nameof(Get), new { id = run.Id }, ToMinimalDetailDto(run));
        }

        // GET: api/checklistruns/{id}
        [HttpGet("{id:int}")]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Get(int id, CancellationToken ct)
        {
            var run = await _runs.GetAsync(id, ct);
            if (run == null) return NotFound();
            return Ok(ToMinimalDetailDto(run));
        }

        // NEW: GET: api/ChecklistRuns?page=1&pageSize=10  (pagination)
        [HttpGet]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> List(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            CancellationToken ct = default)
        {
            page = Math.Max(1, page);
            pageSize = Math.Clamp(pageSize, 1, 100);

            var q = _db.ChecklistRuns
                       .AsNoTracking()
                       .OrderByDescending(r => r.StartedAtUtc);

            var total = await q.CountAsync(ct);
            var entities = await q.Skip((page - 1) * pageSize)
                                  .Take(pageSize)
                                  .ToListAsync(ct);

            var items = entities.Select(r => new ChecklistRunSummaryDto
            {
                Id = r.Id,
                TemplateName = r.Name ?? r.Description ?? $"Run #{r.Id}",
                StartedOn = r.StartedAtUtc,
                CompletedOn = r.SubmittedAtUtc,
                Status = r.Status.ToString(),
                Score = null
            }).ToList();

            // format që pret fronti: { items, total, page, pageSize }
            return Ok(new { items, total, page, pageSize });
        }

        // GET: api/checklistruns/recent?limit=20  (legacy + përdoret si fallback në front)
        [HttpGet("recent")]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Recent([FromQuery] int limit = 20, CancellationToken ct = default)
        {
            var items = await _runs.RecentAsync(limit, ct);

            var dtos = items.Select(r => new ChecklistRunSummaryDto
            {
                Id = r.Id,
                TemplateName = r.Name ?? r.Description ?? $"Run #{r.Id}",
                StartedOn = r.StartedAtUtc,
                CompletedOn = r.SubmittedAtUtc,
                Status = r.Status.ToString(),
                Score = null
            }).ToList();

            return Ok(dtos);
        }

        // POST: api/ChecklistRuns/{id}/submit
        // Merr direkt nje LISTE me items (DTO yt: QuestionId, Value, Note, PhotoUrl, IsCompliant)
        [HttpPost("{id:int}/submit")]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Submit(
            int id,
            [FromBody] List<ChecklistSubmitItemDto> items,
            CancellationToken ct)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var run = await _runs.GetAsync(id, ct);
            if (run == null) return NotFound();

            // Lidhja bëhet me TemplateItemId, jo me RunItem.Id
            var byTemplateId = run.Items.ToDictionary(i => i.ChecklistTemplateItemId);

            foreach (var a in items ?? new List<ChecklistSubmitItemDto>())
            {
                if (!byTemplateId.TryGetValue(a.QuestionId, out var it))
                    continue;

                // ruaj compliance në kolonën e entitetit
                if (a.IsCompliant.HasValue)
                    it.IsCompliant = a.IsCompliant.Value;

                var s = a.Value?.Trim();
                if (!string.IsNullOrEmpty(s))
                {
                    // boolean "po/jo/yes/no/1/0"
                    var lower = s.ToLowerInvariant();
                    if (lower is "po" or "yes" or "true" or "1")
                    {
                        it.YesNo = true;
                        it.Number = null;
                        it.DateTime = null;
                        it.Temperature = null;
                        it.SelectedOptionsJson = null;
                        continue;
                    }
                    if (lower is "jo" or "no" or "false" or "0")
                    {
                        it.YesNo = false;
                        it.Number = null;
                        it.DateTime = null;
                        it.Temperature = null;
                        it.SelectedOptionsJson = null;
                        continue;
                    }

                    // numra me presje ose pikë
                    var sNorm = s.Replace(',', '.');
                    if (double.TryParse(sNorm, NumberStyles.Any, CultureInfo.InvariantCulture, out var n))
                    {
                        it.Number = n;
                        // it.Temperature = n; // nëse do
                        continue;
                    }

                    // datetime
                    if (DateTime.TryParse(
                            s,
                            CultureInfo.InvariantCulture,
                            DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal,
                            out var dt))
                    {
                        it.DateTime = dt;
                        continue;
                    }

                    // JSON (array/obj)
                    if ((s.StartsWith("{") && s.EndsWith("}")) || (s.StartsWith("[") && s.EndsWith("]")))
                    {
                        it.SelectedOptionsJson = s;
                        continue;
                    }

                    // tekst i lirë → ruaje si json
                    it.SelectedOptionsJson = JsonSerializer.Serialize(new { text = s });
                }

                // nëse s’ka Value por ka Note/Photo → ruaji si json
                if (string.IsNullOrWhiteSpace(s) &&
                    (!string.IsNullOrWhiteSpace(a.Note) || !string.IsNullOrWhiteSpace(a.PhotoUrl)))
                {
                    it.SelectedOptionsJson = JsonSerializer.Serialize(new { note = a.Note, photo = a.PhotoUrl });
                }
            }

            // finalize
            run.Status = ChecklistRunStatus.Completed;
            run.SubmittedAtUtc = DateTime.UtcNow;

            var uidStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirst("sub")?.Value;
            if (int.TryParse(uidStr, out var uid))
                run.SubmittedByUserId = uid;

            await _runs.UpdateAsync(run, ct);
            return Ok(ToMinimalDetailDto(run));
        }

        // ----------------- helpers -----------------
        private static object ToMinimalDetailDto(ChecklistRun r)
            => new
            {
                r.Id,
                r.CompanyId,
                TemplateId = r.ChecklistTemplateId,
                r.Name,
                r.Description,
                r.Status,           // ose StatusName = r.Status.ToString()
                r.StartedAtUtc,
                r.SubmittedAtUtc,
                Items = (r.Items ?? new List<ChecklistRunItem>())
                    .OrderBy(i => i.Order)
                    .Select(i => new
                    {
                        i.Id,
                        i.Order,
                        text = i.Text,

                        i.YesNo,
                        i.Number,
                        i.DateTime,
                        i.Temperature,
                        i.SelectedOptionsJson,
                        i.IsCompliant,
                        i.ChecklistTemplateItemId
                    })
                    .ToList()
            };
    }
}
