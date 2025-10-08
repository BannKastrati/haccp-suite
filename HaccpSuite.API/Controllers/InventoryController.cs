using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [Authorize(Roles = "Admin,Verifier,Operator")] // ✅ vetë kufizimi i aksesit
    public class InventoryController : ControllerBase
    {
        private readonly IInventoryService _service;

        public InventoryController(IInventoryService service)
        {
            _service = service;
        }

        // GET: api/inventory
        [HttpGet]
        public async Task<ActionResult<IEnumerable<InventoryItemDto>>> GetAll()
        {
            var items = await _service.GetAllAsync();
            return Ok(items);
        }

        // GET: api/inventory/5
        [HttpGet("{id}")]
        public async Task<ActionResult<InventoryItemDto>> GetById(int id)
        {
            var item = await _service.GetByIdAsync(id);
            if (item == null) return NotFound();
            return Ok(item);
        }

        // POST: api/inventory
        [HttpPost]
        [Authorize(Roles = "Admin")] // vetëm Admin lejohet të krijojë
        public async Task<IActionResult> Create([FromBody] InventoryItemDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            await _service.CreateAsync(dto);
            return Ok(new { message = "Inventory item created successfully" });
        }

        // PUT: api/inventory/5
        [HttpPut("{id}")]
        [Authorize(Roles = "Admin")] // vetëm Admin mund të përditësojë
        public async Task<IActionResult> Update(int id, [FromBody] InventoryItemDto dto)
        {
            if (id != dto.Id) return BadRequest("ID mismatch");
            if (!ModelState.IsValid) return BadRequest(ModelState);

            await _service.UpdateAsync(dto);
            return Ok(new { message = "Inventory item updated successfully" });
        }

        // DELETE: api/inventory/5
        [HttpDelete("{id}")]
        [Authorize(Roles = "Admin")] // vetëm Admin mund të fshijë
        public async Task<IActionResult> Delete(int id)
        {
            await _service.DeleteAsync(id);
            return Ok(new { message = "Inventory item deleted successfully" });
        }
    }
}
