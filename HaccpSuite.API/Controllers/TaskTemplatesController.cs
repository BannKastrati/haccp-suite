using HaccpSuite.API.Filters;
using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Interfaces;    
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/tasks/templates")]
    [DevImpersonate]
    [Authorize]
    public class TaskTemplatesController : ControllerBase
    {
        private readonly ITaskTemplateService _templates;
        public TaskTemplatesController(ITaskTemplateService templates) => _templates = templates;

        // GET: api/tasks/templates
        [HttpGet]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin, Role.CompanyAdmin)]
        public async Task<ActionResult<IReadOnlyList<TaskTemplateDto>>> List([FromQuery] int? devUserId = null)
            => Ok(await _templates.GetAllAsync());

        // POST: api/tasks/templates
        [HttpPost]
        [RequireRole(Role.Admin, Role.CompanyAdmin, Role.Operator)]
        public async Task<IActionResult> Create([FromBody] TaskTemplateDto dto, [FromQuery] int? devUserId = null)
        {
            var created = await _templates.CreateAsync(dto);
            // return 201 with a location (optionally you can expose a GET by id)
            return CreatedAtAction(nameof(List), new { id = created.Id }, created);
        }

        [HttpPut("{id:int}")]
        [RequireRole(Role.Admin, Role.Verifier, Role.Operator, Role.CompanyAdmin)]
        public async Task<IActionResult> Update(int id, [FromBody] TaskTemplateDto dto, [FromQuery] int? devUserId = null)
        {
            await _templates.UpdateAsync(id, dto);
            return NoContent();
        }

        [HttpDelete("{id:int}")]
        [RequireRole(Role.Admin, Role.Verifier, Role.CompanyAdmin)]
        public async Task<IActionResult> Delete(int id, [FromQuery] int? devUserId = null)
        {
            await _templates.DeleteAsync(id);
            return NoContent();
        }
    }
}
