using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Interfaces;
using Microsoft.AspNetCore.Mvc;
using HaccpSuite.API.Filters;
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Auth;
using Microsoft.AspNetCore.Authorization;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [DevImpersonate]
    [Authorize]
    public class ChecklistTemplatesController : ControllerBase
    {
        private readonly IChecklistTemplateService _service;
        private readonly IChecklistTemplateRepository _repo;
        private readonly IUserContext _user;

        public ChecklistTemplatesController(IChecklistTemplateService service, IChecklistTemplateRepository repo, IUserContext user)
        {
            _service = service;
            _repo = repo;
            _user = user;
        }

        // GET api/checklisttemplates/{id}
        [HttpGet("{id:int}")]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Get(int id, CancellationToken ct)
        {
            var dto = await _service.GetAsync(id, ct);
            return dto is null ? NotFound() : Ok(dto);
        }

        // POST api/checklisttemplates
        [HttpPost]
        [RequireRole(Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Create([FromBody] ChecklistTemplateCreateDto dto, CancellationToken ct)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            if (dto.CompanyId <= 0)
                return BadRequest("CompanyId is required.");

            var id = await _service.CreateAsync(dto, ct);
            return CreatedAtAction(nameof(Get), new { id }, id);
        }

        // PUT api/checklisttemplates/{id}
        [HttpPut("{id:int}")]
        [RequireRole(Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Update(int id, [FromBody] ChecklistTemplateUpdateDto dto, CancellationToken ct)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            await _service.UpdateAsync(id, dto, ct);
            return NoContent();
        }

        // DELETE api/checklisttemplates/{id}
        [HttpDelete("{id:int}")]
        [RequireRole(Role.Admin)]
        public async Task<IActionResult> Delete(int id, CancellationToken ct)
        {
            await _service.DeleteAsync(id, ct);
            return NoContent();
        }

        [HttpGet]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> List(
        [FromQuery] int? companyId,
        [FromQuery] bool onlyActive = true,
        CancellationToken ct = default)
        {
            var cid = companyId ?? _user.CompanyId;

            var q = _repo.Query().AsNoTracking();

            if (cid.HasValue)
                q = q.Where(t => t.CompanyId == cid.Value);

            if (onlyActive)
                q = q.Where(t => t.IsActive);

            var list = await q
                .OrderBy(t => t.Name)
                .Select(t => new ChecklistTemplateListItemDto
                {
                    Id = t.Id,
                    Name = t.Name,
                    Description = t.Description,
                    IsActive = t.IsActive
                })
                .ToListAsync(ct);

            return Ok(list);
        }
    }
}
