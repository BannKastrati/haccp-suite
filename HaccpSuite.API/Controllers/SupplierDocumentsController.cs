using System.Threading;
using System.Threading.Tasks;
using HaccpSuite.API.Filters;
using HaccpSuite.Core.Auth;
using HaccpSuite.Core.DTOs.Suppliers;
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/suppliers/{supplierId:int}/documents")]
    [DevImpersonate]
    [Authorize]
    public sealed class SupplierDocumentsController : ControllerBase
    {
        private readonly ISupplierDocumentService _service;
        private readonly IUserContext _user;

        public SupplierDocumentsController(
        ISupplierDocumentService service,
        IUserContext user)
        {
            _service = service;
            _user = user;
        }
        public sealed record SetStatusRequest(string Status, string? Notes);

        // GET: /api/suppliers/{supplierId}/documents?page=1&pageSize=10
        [HttpGet]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> List(
            int supplierId,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10,
            CancellationToken ct = default)
        {
            var (items, total) = await _service.ListPagedAsync(supplierId, page, pageSize, ct);
            return Ok(new { items, total, page, pageSize });
        }

        // POST: /api/suppliers/{supplierId}/documents/upload
        [HttpPost("upload")]
        [Consumes("multipart/form-data")]                       // 👈 shmang 415
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)] // 👈 lejo edhe Operator
        [RequestSizeLimit(25 * 1024 * 1024)] // 25MB
        public async Task<ActionResult<SupplierDocumentDto>> Upload(
            int supplierId,
            [FromForm] SupplierDocumentUploadDto form,
            CancellationToken ct = default)
        {
            // 👇 siguri bazë
            if (form?.File == null || form.File.Length == 0)
                return BadRequest(new { error = "File is required." });

            var result = await _service.UploadAsync(supplierId, form, ct);
            return Ok(result);
        }

        [HttpDelete("{documentId:int}")]
        [RequireRole(Role.Admin, Role.Verifier)]
        public async Task<IActionResult> Delete(
            int supplierId,
            int documentId,
            CancellationToken ct = default)
        {
            var ok = await _service.DeleteAsync(documentId, ct);
            return ok ? NoContent() : NotFound();
        }

        [HttpPut("{documentId:int}/status")]
        [RequireRole(Role.Verifier, Role.Admin)]

        [HttpPost("{documentId:int}/status")]
        [RequireRole(Role.Verifier, Role.Admin)]
        public async Task<ActionResult<SupplierDocumentDto>> SetStatus(int supplierId, int documentId, [FromBody] SupplierDocumentStatusUpdateDto body, CancellationToken ct = default)
        {
            var result = await _service.SetStatusAsync(documentId, body.Status, body.Notes, ct);
            return result is null ? NotFound() : Ok(result);
        }

    }
}
