using HaccpSuite.API.Filters;
using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin,Verifier,Operator")]
    public class InventoryController : ControllerBase
    {
        private readonly IInventoryService _service;

        public InventoryController(IInventoryService service)
        {
            _service = service;
        }

        // GET: api/inventory
        [HttpGet]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<ActionResult<IEnumerable<InventoryItemDto>>> GetAll()
        {
            var items = await _service.GetAllAsync();
            return Ok(items);
        }

        // GET: api/inventory/5
        [HttpGet("{id}")]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<ActionResult<InventoryItemDto>> GetById(int id)
        {
            var item = await _service.GetByIdAsync(id);
            if (item == null) return NotFound();
            return Ok(item);
        }

        // POST: api/inventory
        [HttpPost]
        [RequireRole(Role.Admin, Role.CompanyAdmin, Role.Operator)]
        public async Task<IActionResult> Create([FromBody] InventoryItemDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            await _service.CreateAsync(dto);
            return Ok(new { message = "Inventory item created successfully" });
        }

        // PUT: api/inventory/5
        [HttpPut("{id}")]
        [RequireRole(Role.Admin, Role.CompanyAdmin, Role.Operator)]
        public async Task<IActionResult> Update(int id, [FromBody] InventoryItemDto dto)
        {
            if (id != dto.Id) return BadRequest("ID mismatch");
            if (!ModelState.IsValid) return BadRequest(ModelState);

            await _service.UpdateAsync(dto);
            return Ok(new { message = "Inventory item updated successfully" });
        }

        // DELETE: api/inventory/5
        [HttpDelete("{id}")]
        [RequireRole(Role.Admin, Role.CompanyAdmin)]
        public async Task<IActionResult> Delete(int id)
        {
            await _service.DeleteAsync(id);
            return Ok(new { message = "Inventory item deleted successfully" });
        }
    }
}
