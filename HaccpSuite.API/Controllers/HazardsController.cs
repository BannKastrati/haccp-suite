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
    [Route("api/[controller]")]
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

        // GET: api/hazards
        [HttpGet]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin, Role.CompanyAdmin)]
        public async Task<IActionResult> GetAll([FromQuery] int? devUserId = null)
        {
            // Global EF query filters (nëse i ke vendosur) do bëjnë scoping automatikisht.
            var hazards = await _hazardService.GetAllHazardsAsync();
            return Ok(hazards);
        }

        // GET: api/hazards/5
        [HttpGet("{id:int}")]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin, Role.CompanyAdmin)]
        public async Task<IActionResult> Get(int id, [FromQuery] int? devUserId = null)
        {
            var hazard = await _hazardService.GetHazardByIdAsync(id);
            return hazard is null ? NotFound() : Ok(hazard);
        }

        // POST: api/hazards
        // Sipas politikës: vetëm Verifier/Admin/CompanyAdmin mund të krijojnë.
        [HttpPost]
        [RequireRole(Role.Verifier, Role.Admin, Role.CompanyAdmin)]
        public async Task<IActionResult> Create([FromBody] HazardDto dto, [FromQuery] int? devUserId = null)
        {
            if (!ModelState.IsValid)
                return ValidationProblem(ModelState);

            // SERVER-SOURCE-OF-TRUTH: nëse UI s’jep CompanyId, vendose nga user i loguar
            if (dto.CompanyId <= 0 && _user.CompanyId.HasValue)
                dto.CompanyId = _user.CompanyId.Value;

            if (dto.CompanyId <= 0)
                return BadRequest("CompanyId is required.");

            try
            {
                var created = await _hazardService.CreateHazardAsync(dto);
                return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
            }
            catch (ArgumentException ex)   // p.sh. "Company does not exist."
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
        // Sipas politikës: vetëm Verifier/Admin/CompanyAdmin mund të bëjnë update.
        [HttpPut("{id:int}")]
        [RequireRole(Role.Verifier, Role.Admin, Role.CompanyAdmin)]
        public async Task<IActionResult> Update(int id, [FromBody] HazardDto dto, [FromQuery] int? devUserId = null)
        {
            if (id != dto.Id)
                return BadRequest("Id mismatch.");

            // SERVER-SOURCE-OF-TRUTH: fallback për CompanyId nëse mungon
            if (dto.CompanyId <= 0 && _user.CompanyId.HasValue)
                dto.CompanyId = _user.CompanyId.Value;

            if (dto.CompanyId <= 0)
                return BadRequest("CompanyId is required.");

            try
            {
                var updated = await _hazardService.UpdateHazardAsync(id, dto);
                if (updated == null) return NotFound();
                return Ok(updated); // ose NoContent() nëse preferon pa payload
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
        [HttpDelete("{id:int}")]
        [RequireRole(Role.Admin, Role.CompanyAdmin)]
        public async Task<IActionResult> Delete(int id, [FromQuery] int? devUserId = null)
        {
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
