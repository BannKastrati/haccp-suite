using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Interfaces;
using Microsoft.AspNetCore.Mvc;
using HaccpSuite.API.Filters;
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Auth;
using Microsoft.AspNetCore.Authorization;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")] // -> api/hazards
    [DevImpersonate]
    [Authorize]
    public class HazardsController : ControllerBase
    {
        private readonly IHazardService _hazardService;
        private readonly IUserContext _user;

        public HazardsController(IHazardService hazardService, IUserContext user)
        {
            _hazardService = hazardService;
            _user = user;
        }

        private bool IsGlobal => _user.Role is Role.Admin or Role.Verifier;

        // GET: api/hazards
        [HttpGet]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin, Role.CompanyAdmin)]
        public async Task<IActionResult> GetAll([FromQuery] int? devUserId = null)
        {
            // If you have EF global filters in the service/repo, they will scope results automatically.
            var hazards = await _hazardService.GetAllHazardsAsync();
            return Ok(hazards);
        }

        // GET: api/hazards/5
        [HttpGet("{id:int}")]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin, Role.CompanyAdmin)]
        public async Task<IActionResult> Get(int id, [FromQuery] int? devUserId = null)
        {
            var hazard = await _hazardService.GetHazardByIdAsync(id);
            if (hazard is null) return NotFound();

            // Non-global users can only read hazards within their own company
            if (!IsGlobal)
            {
                if (_user.CompanyId is null || hazard.CompanyId != _user.CompanyId) return Forbid();
            }

            return Ok(hazard);
        }

        // POST: api/hazards
        // Operator + CompanyAdmin + Verifier + Admin can create.
        // Operator/CompanyAdmin are restricted to their own company.
        [HttpPost]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Create([FromBody] HazardDto dto, [FromQuery] int? devUserId = null)
        {
            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            if (!IsGlobal)
            {
                // Operators / CompanyAdmins must create only for their own company
                if (!_user.CompanyId.HasValue) return Forbid();
                dto.CompanyId = _user.CompanyId.Value; // enforce company
            }
            else
            {
                // Admin / Verifier must provide a valid CompanyId
                if (dto.CompanyId <= 0) return BadRequest("CompanyId is required.");
            }

            try
            {
                var created = await _hazardService.CreateHazardAsync(dto);
                return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
            }
            catch (ArgumentException ex)
            {
                ModelState.AddModelError("", ex.Message);
                return ValidationProblem(ModelState);
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid();
            }
        }

        // PUT: api/hazards/5
        // Operator + CompanyAdmin + Verifier + Admin can update.
        // Operator/CompanyAdmin only within their own company.
        [HttpPut("{id:int}")]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Update(int id, [FromBody] HazardDto dto, [FromQuery] int? devUserId = null)
        {
            if (id != dto.Id)
                return BadRequest("Id mismatch.");

            var existing = await _hazardService.GetHazardByIdAsync(id);
            if (existing is null) return NotFound();

            if (!IsGlobal)
            {
                // Operators / CompanyAdmins can only update hazards from their own company
                if (_user.CompanyId is null || existing.CompanyId != _user.CompanyId) return Forbid();
                // Keep company locked to the existing record
                dto.CompanyId = existing.CompanyId;
            }
            else
            {
                // Admin/Verifier: require a valid company id (or keep existing if you prefer)
                if (dto.CompanyId <= 0) dto.CompanyId = existing.CompanyId;
            }

            try
            {
                var updated = await _hazardService.UpdateHazardAsync(id, dto);
                if (updated is null) return NotFound();
                return Ok(updated); // or NoContent()
            }
            catch (ArgumentException ex)
            {
                ModelState.AddModelError("", ex.Message);
                return ValidationProblem(ModelState);
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid();
            }
        }

        // DELETE: api/hazards/5
        // Only Admin + CompanyAdmin. CompanyAdmin only within their company.
        [HttpDelete("{id:int}")]
        [RequireRole(Role.Admin, Role.CompanyAdmin)]
        public async Task<IActionResult> Delete(int id, [FromQuery] int? devUserId = null)
        {
            var existing = await _hazardService.GetHazardByIdAsync(id);
            if (existing is null) return NotFound();

            if (_user.Role == Role.CompanyAdmin)
            {
                if (_user.CompanyId is null || existing.CompanyId != _user.CompanyId) return Forbid();
            }

            try
            {
                var deleted = await _hazardService.DeleteHazardAsync(id);
                return deleted ? NoContent() : NotFound();
            }
            catch (UnauthorizedAccessException)
            {
                return Forbid();
            }
        }
    }
}
