using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;
using HaccpSuite.Infrastructure.Data;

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
        private readonly ApplicationDbContext _db;
        private readonly IAccessScope _scope;

        public ChecklistRunsController(
            IChecklistRunRepository runs,
            IChecklistTemplateRepository templates,
            IUserContext user,
            ApplicationDbContext db,
            IAccessScope scope)
        {
            _runs = runs;
            _templates = templates;
            _user = user;
            _db = db;
            _scope = scope;
        }

        // POST: api/checklistruns/start
        [HttpPost("start")]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Start([FromBody] ChecklistRunStartDto dto, CancellationToken ct)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            if (dto == null) return BadRequest("Body required.");
            if (dto.TemplateId <= 0) return BadRequest("TemplateId is required.");

            var tpl = await _templates.GetAsync(dto.TemplateId, ct);
            if (tpl == null) return NotFound("Template not found.");

            // CompanyId mund të jetë nullable -> kontrollo dhe refuzo nëse s'ka vlerë
            if (!tpl.CompanyId.HasValue) return Forbid();

            var cid = tpl.CompanyId.Value;
            if (!await _scope.CanAccessCompanyAsync(cid, ct))
                return Forbid();

            var run = new ChecklistRun
            {
                CompanyId = cid,
                ChecklistTemplateId = tpl.Id,
                Name = tpl.Name,
                Description = tpl.Description,
                Status = ChecklistRunStatus.Draft,
                StartedAtUtc = DateTime.UtcNow,
                SubmittedAtUtc = null,
                SubmittedByUserId = null
            };

            foreach (var ti in (tpl.Items ?? new List<ChecklistTemplateItem>()).OrderBy(i => i.Order))
            {
                run.Items.Add(new ChecklistRunItem
                {
                    ChecklistTemplateItemId = ti.Id,
                    Order = ti.Order,
                    Text = ti.Text ?? string.Empty
                });
            }

            await _runs.AddAsync(run, ct);
            return CreatedAtAction(nameof(Get), new { id = run.Id }, ToMinimalDetailDto(run));
        }

        // GET: api/checklistruns/{id}
        [HttpGet("{id:int}")]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Get(int id, CancellationToken ct)
        {
            var run = await _runs.GetAsync(id, ct);
            if (run == null) return NotFound();

            if (!run.CompanyId.HasValue) return Forbid();
            if (!await _scope.CanAccessCompanyAsync(run.CompanyId.Value, ct))
                return Forbid();

            return Ok(ToDetailDto(run));
        }

        // GET: api/ChecklistRuns?page=1&pageSize=10&companyId=...
        [HttpGet]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> List(
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            [FromQuery] int? companyId = null,
            CancellationToken ct = default)
        {
            page = Math.Max(1, page);
            pageSize = Math.Clamp(pageSize, 1, 100);

            // Allowed companies per user/role
            var allowed = _scope.AllowedCompanyIds()?.ToList() ?? new List<int>();
            if (allowed.Count == 0)
                return Ok(new { items = new List<ChecklistRunSummaryDto>(), total = 0, page, pageSize });

            IQueryable<ChecklistRun> q = _db.ChecklistRuns.AsNoTracking()
                .Where(r => r.CompanyId.HasValue && allowed.Contains(r.CompanyId.Value));

            // Optional filter within allowed set
            if (companyId.HasValue)
            {
                if (!allowed.Contains(companyId.Value)) return Forbid();
                q = q.Where(r => r.CompanyId == companyId.Value);
            }

            q = q.OrderByDescending(r => r.StartedAtUtc);

            var total = await q.CountAsync(ct);
            var entities = await q.Skip((page - 1) * pageSize)
                                  .Take(pageSize)
                                  .ToListAsync(ct);

            var companyIds = entities.Where(r => r.CompanyId.HasValue)
                                     .Select(r => r.CompanyId!.Value)
                                     .Distinct()
                                     .ToList();

            var companyMap = await _db.Companies.AsNoTracking()
                .Where(c => companyIds.Contains(c.Id))
                .Select(c => new { c.Id, c.Name })
                .ToDictionaryAsync(x => x.Id, x => x.Name ?? $"Company #{x.Id}", ct);

            var items = entities.Select(r => new ChecklistRunSummaryDto
            {
                Id = r.Id,
                TemplateName = r.Name ?? r.Description ?? $"Run #{r.Id}",
                StartedOn = r.StartedAtUtc,
                CompletedOn = r.SubmittedAtUtc,
                Status = r.Status.ToString(),
                Score = null,
                CompanyName = (r.CompanyId.HasValue && companyMap.TryGetValue(r.CompanyId.Value, out var nm)) ? nm : null
            }).ToList();

            return Ok(new { items, total, page, pageSize });
        }


        // GET: api/checklistruns/recent?limit=20
        [HttpGet("recent")]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Recent([FromQuery] int limit = 20, CancellationToken ct = default)
        {
            var allowed = _scope.AllowedCompanyIds()?.ToList() ?? new List<int>();

            var entities = await _db.ChecklistRuns.AsNoTracking()
                .Where(r => r.CompanyId.HasValue && allowed.Contains(r.CompanyId.Value))
                .OrderByDescending(r => r.StartedAtUtc)
                .Take(Math.Clamp(limit, 1, 100))
                .ToListAsync(ct);

            var dtos = entities.Select(r => new ChecklistRunSummaryDto
            {
                Id = r.Id,
                TemplateName = r.Name ?? r.Description ?? $"Run #{r.Id}",
                StartedOn = r.StartedAtUtc,
                CompletedOn = r.SubmittedAtUtc,
                Status = r.Status.ToString(),
                Score = null,
            }).ToList();

            return Ok(dtos);
        }

        // POST: api/ChecklistRuns/{id}/submit
        [HttpPost("{id:int}/submit")]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Submit(
            int id,
            [FromBody] List<ChecklistSubmitItemDto> items,
            CancellationToken ct)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var run = await _runs.GetAsync(id, ct);
            if (run == null) return NotFound();

            if (!run.CompanyId.HasValue) return Forbid();
            if (!await _scope.CanAccessCompanyAsync(run.CompanyId.Value, ct))
                return Forbid();

            var byTemplateId = run.Items.ToDictionary(i => i.ChecklistTemplateItemId);

            foreach (var a in items ?? new List<ChecklistSubmitItemDto>())
            {
                if (!byTemplateId.TryGetValue(a.QuestionId, out var it))
                    continue;

                if (a.IsCompliant.HasValue)
                    it.IsCompliant = a.IsCompliant.Value;

                var s = a.Value?.Trim();
                if (!string.IsNullOrEmpty(s))
                {
                    var lower = s.ToLowerInvariant();
                    if (lower is "po" or "yes" or "true" or "1")
                    {
                        it.YesNo = true;
                        it.Number = null; it.DateTime = null; it.Temperature = null; it.SelectedOptionsJson = null;
                        continue;
                    }
                    if (lower is "jo" or "no" or "false" or "0")
                    {
                        it.YesNo = false;
                        it.Number = null; it.DateTime = null; it.Temperature = null; it.SelectedOptionsJson = null;
                        continue;
                    }

                    var sNorm = s.Replace(',', '.');
                    if (double.TryParse(sNorm, NumberStyles.Any, CultureInfo.InvariantCulture, out var n))
                    {
                        it.Number = n;
                        continue;
                    }

                    if (DateTime.TryParse(
                            s,
                            CultureInfo.InvariantCulture,
                            DateTimeStyles.AssumeUniversal | DateTimeStyles.AdjustToUniversal,
                            out var dt))
                    {
                        it.DateTime = dt;
                        continue;
                    }

                    if ((s.StartsWith("{") && s.EndsWith("}")) || (s.StartsWith("[") && s.EndsWith("]")))
                    {
                        it.SelectedOptionsJson = s;
                        continue;
                    }

                    it.SelectedOptionsJson = JsonSerializer.Serialize(new { text = s });
                }

                if (string.IsNullOrWhiteSpace(s) &&
                    (!string.IsNullOrWhiteSpace(a.Note) || !string.IsNullOrWhiteSpace(a.PhotoUrl)))
                {
                    it.SelectedOptionsJson = JsonSerializer.Serialize(new { note = a.Note, photo = a.PhotoUrl });
                }
            }

            run.Status = ChecklistRunStatus.Completed;
            run.SubmittedAtUtc = DateTime.UtcNow;

            var uidStr = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirst("sub")?.Value;
            if (int.TryParse(uidStr, out var uid))
                run.SubmittedByUserId = uid;

            await _runs.UpdateAsync(run, ct);
            return Ok(ToDetailDto(run));
        }

        private static int CalcCompliancePercent(ChecklistRun r)
        {
            var total = r.Items?.Count ?? 0;
            if (total == 0) return 100;
            var failed = r.Items!.Count(i => i.IsCompliant == false);
            var percent = (int)Math.Round(((double)(total - failed) / total) * 100);
            return Math.Clamp(percent, 0, 100);
        }

        private static object ToDetailDto(ChecklistRun r)
            => new
            {
                r.Id,
                r.CompanyId,
                TemplateId = r.ChecklistTemplateId,
                r.Name,
                r.Description,
                Status = r.Status.ToString(),
                r.StartedAtUtc,
                r.SubmittedAtUtc,

                CompliancePercent = CalcCompliancePercent(r),
                NonCompliances = (r.Items ?? new List<ChecklistRunItem>())
                    .Where(i => i.IsCompliant == false)
                    .OrderBy(i => i.Order)
                    .Select(i => new
                    {
                        i.Order,
                        text = i.Text,
                        noteOrJson = i.SelectedOptionsJson
                    })
                    .ToList(),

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

        private static object ToMinimalDetailDto(ChecklistRun r)
            => new
            {
                r.Id,
                r.CompanyId,
                TemplateId = r.ChecklistTemplateId,
                r.Name,
                r.Description,
                Status = r.Status.ToString(),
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
