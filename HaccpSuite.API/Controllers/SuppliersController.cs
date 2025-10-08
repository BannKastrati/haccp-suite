using HaccpSuite.API.Filters; // [RequireRole]
using HaccpSuite.Core.DTOs.Suppliers;
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Interfaces;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class SuppliersController : ControllerBase
    {
        private readonly ISupplierService _svc;
        public SuppliersController(ISupplierService svc) => _svc = svc;

        // READ (all roles can read)
        [HttpGet]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)]
        public async Task<ActionResult<IEnumerable<SupplierListItemDto>>> List([FromQuery] string? search)
        {
            var rows = await _svc.ListAsync(search);
            return Ok(rows);
        }

        // CREATE (Admin only)
        [HttpPost]
        [RequireRole(Role.Admin)]
        public async Task<ActionResult<SupplierListItemDto>> Create([FromBody] SupplierCreateDto dto)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            var result = await _svc.CreateAsync(dto);
            return CreatedAtAction(nameof(List), new { id = result.Id }, result);
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id, CancellationToken ct)
        {
            var dto = await _svc.GetDetailAsync(id, ct);
            if (dto == null) return NotFound();
            return Ok(dto);
        }

        [HttpPost("{id:int}/approve")]
        [RequireRole(Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Approve(int id, CancellationToken ct = default)
        {
            int? userId = TryGetUserId();
            var dto = await _svc.ApproveAsync(id, userId);
            return dto is null ? NotFound() : Ok(dto);
        }

        [HttpPost("{id:int}/reject")]
        [RequireRole(Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Reject(int id, [FromBody] SupplierModerationDto? body, CancellationToken ct = default)
        {
            int? userId = TryGetUserId();
            var dto = await _svc.RejectAsync(id, body?.Reason, userId);
            return dto is null ? NotFound() : Ok(dto);
        }

        [HttpPut("{id:int}/status")]
        public async Task<IActionResult> UpdateStatus(int id, [FromBody] SupplierStatusUpdateDto dto, CancellationToken ct)
        {
            if (dto == null || string.IsNullOrWhiteSpace(dto.Status))
            return BadRequest("Status is required.");

            var result = await _svc.SetStatusAsync(id, dto.Status, ct);
            if (result == null) return NotFound();

            return Ok(result);
        }


    private int? TryGetUserId()
        {
            var v = User.FindFirstValue(ClaimTypes.NameIdentifier) ?? User.FindFirst("sub")?.Value;
            return int.TryParse(v, out var id) ? id : (int?)null;
        }
    }
}
