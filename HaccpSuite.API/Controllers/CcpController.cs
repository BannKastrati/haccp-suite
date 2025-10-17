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
    [Route("api/ccps")]
    [DevImpersonate]
    [Authorize]
    public class CcpController : ControllerBase
    {
        private readonly ICcpService _ccpService;
        private readonly IUserContext _user;

        public CcpController(ICcpService ccpService, IUserContext user)
        {
            _ccpService = ccpService;
            _user = user;
        }

        private bool IsGlobal => _user.Role is Role.Admin or Role.Verifier;

        // GET: api/ccps?companyId=...
        [HttpGet]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> GetAll([FromQuery] int? companyId = null, [FromQuery] int? devUserId = null)
        {
            if (IsGlobal)
            {
                if (companyId.HasValue)
                    return Ok(await _ccpService.GetCcpsByCompanyAsync(companyId.Value));

                var all = await _ccpService.GetAllCcpsAsync();
                return Ok(all);
            }

            if (!_user.CompanyId.HasValue) return Forbid();
            var mine = await _ccpService.GetCcpsByCompanyAsync(_user.CompanyId.Value);
            return Ok(mine);
        }

        // GET: api/ccps/5
        [HttpGet("{id:int}")]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Get(int id, [FromQuery] int? devUserId = null)
        {
            var ccp = await _ccpService.GetCcpByIdAsync(id);
            if (ccp is null) return NotFound();

            if (!IsGlobal)
            {
                if (_user.CompanyId is null || ccp.CompanyId != _user.CompanyId) return Forbid();
            }

            return Ok(ccp);
        }

        // POST: api/ccps
        // Create: Admin + CompanyAdmin + Verifier (Operator NO)
        [HttpPost]
        [RequireRole(Role.Admin, Role.CompanyAdmin, Role.Verifier)]
        public async Task<IActionResult> Create([FromBody] CcpDto dto, [FromQuery] int? devUserId = null)
        {
            if (!ModelState.IsValid) return ValidationProblem(ModelState);

            if (!IsGlobal)
            {
                if (!_user.CompanyId.HasValue) return Forbid();
                dto.CompanyId = _user.CompanyId.Value; // enforce company
            }
            else
            {
                if (dto.CompanyId <= 0) return BadRequest("CompanyId is required.");
            }

            var created = await _ccpService.CreateCcpAsync(dto);
            return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
        }

        // PUT: api/ccps/5
        // Update: Admin + CompanyAdmin + Verifier (Operator NO)
        [HttpPut("{id:int}")]
        [RequireRole(Role.Admin, Role.CompanyAdmin, Role.Verifier)]
        public async Task<IActionResult> Update(int id, [FromBody] CcpDto dto, [FromQuery] int? devUserId = null)
        {
            if (id != dto.Id) return BadRequest("ID mismatch");

            var existing = await _ccpService.GetCcpByIdAsync(id);
            if (existing is null) return NotFound();

            if (!IsGlobal)
            {
                if (_user.CompanyId is null || existing.CompanyId != _user.CompanyId) return Forbid();
                dto.CompanyId = existing.CompanyId; // lock company
            }
            else
            {
                if (dto.CompanyId <= 0) dto.CompanyId = existing.CompanyId;
            }

            var updated = await _ccpService.UpdateCcpAsync(id, dto);
            return updated is null ? NotFound() : Ok(updated);
        }

        // DELETE: api/ccps/5
        // Delete: Admin + CompanyAdmin (Verifier/Operator NO)
        [HttpDelete("{id:int}")]
        [RequireRole(Role.Admin, Role.CompanyAdmin)]
        public async Task<IActionResult> Delete(int id, [FromQuery] int? devUserId = null)
        {
            var existing = await _ccpService.GetCcpByIdAsync(id);
            if (existing is null) return NotFound();

            if (_user.Role == Role.CompanyAdmin)
            {
                if (_user.CompanyId is null || existing.CompanyId != _user.CompanyId) return Forbid();
            }

            var result = await _ccpService.DeleteCcpAsync(id);
            return result ? NoContent() : NotFound();
        }

        // GET: api/ccps/company/18
        [HttpGet("company/{companyId:int}")]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> GetByCompany(int companyId, [FromQuery] int? devUserId = null)
        {
            if (!IsGlobal)
            {
                if (_user.CompanyId is null || _user.CompanyId != companyId) return Forbid();
            }

            var filtered = await _ccpService.GetCcpsByCompanyAsync(companyId);
            return Ok(filtered);
        }
    }
}
