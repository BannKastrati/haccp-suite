using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Interfaces;
using Microsoft.AspNetCore.Mvc;
using HaccpSuite.API.Filters;
using HaccpSuite.Core.Enums;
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

        public CcpController(ICcpService ccpService)
        {
            _ccpService = ccpService;
        }

        // GET: api/ccp
        [HttpGet]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> GetAll([FromQuery] int? companyId, [FromQuery] int? devUserId = null)
        {
            if (companyId.HasValue)
            {
                var filtered = await _ccpService.GetCcpsByCompanyAsync(companyId.Value);
                return Ok(filtered);
            }

            var ccps = await _ccpService.GetAllCcpsAsync();
            return Ok(ccps);
        }

        // GET: api/ccp/5
        [HttpGet("{id:int}")]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Get(int id, [FromQuery] int? devUserId = null)
        {
            var ccp = await _ccpService.GetCcpByIdAsync(id);
            return ccp is null ? NotFound() : Ok(ccp);
        }

        // POST: api/ccp
        [HttpPost]
        [RequireRole(Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Create([FromBody] CcpDto dto, [FromQuery] int? devUserId = null)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var created = await _ccpService.CreateCcpAsync(dto);
            return CreatedAtAction(nameof(Get), new { id = created.Id }, created);
        }

        // PUT: api/ccp/5
        [HttpPut("{id:int}")]
        [RequireRole(Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Update(int id, [FromBody] CcpDto dto, [FromQuery] int? devUserId = null)
        {
            if (id != dto.Id)
                return BadRequest("ID mismatch");

            var updated = await _ccpService.UpdateCcpAsync(id, dto);
            return updated is null ? NotFound() : Ok(updated);
        }

        // DELETE: api/ccp/5
        [HttpDelete("{id:int}")]
        [RequireRole(Role.Admin)]
        public async Task<IActionResult> Delete(int id, [FromQuery] int? devUserId = null)
        {
            var result = await _ccpService.DeleteCcpAsync(id);
            return result ? NoContent() : NotFound();
        }

        [HttpGet("company/{companyId:int}")]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> GetByCompany(int companyId, [FromQuery] int? devUserId = null)
        {
            var filtered = await _ccpService.GetCcpsByCompanyAsync(companyId);
            return Ok(filtered);
        }
    }
}
