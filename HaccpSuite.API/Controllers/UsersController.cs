// HaccpSuite.API/Controllers/UsersController.cs
using HaccpSuite.API.Filters;
using HaccpSuite.Core.Auth;
using HaccpSuite.Core.DTOs.Users;
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/users")]     // <-- vetëm një route (hiq "api/admin/users" që shkaktonte AmbiguousMatch)
    [AllowAnonymous]         // bypass fallback auth në Dev; kontrollojmë manualisht poshtë me _u
    [DevImpersonate]         // lejon ?devUserId=... / X-Dev-UserId në Development
    public class UsersController : ControllerBase
    {
        private readonly IUserAdminService _svc;
        private readonly IUserContext _u;

        public UsersController(IUserAdminService svc, IUserContext u)
        {
            _svc = svc;
            _u = u;
        }

        // GET /api/users
        [HttpGet]
        public async Task<ActionResult<IReadOnlyList<UserSummaryDto>>> List(
            [FromQuery] string? role = null,
            [FromQuery] int? companyId = null)
        {
            // duhet të “jesh loguar” (edhe me devUserId)
            if (_u.UserId is null)
                return Unauthorized(new { error = "Unauthorized", hint = "In Development use ?devUserId=<id> or X-Dev-UserId header." });

            // jo-Adminët shohin vetëm kompaninë e tyre
            if (_u.Role != Role.Admin)
            {
                if (_u.CompanyId is null) return Forbid();
                companyId = _u.CompanyId;
            }

            var rows = await _svc.ListAsync(role, companyId);
            return Ok(rows);
        }

        // POST /api/users
        [HttpPost]
        public async Task<ActionResult> Create(
            [FromBody] CreateUserDto dto,
            [FromQuery] int? devUserId = null,                                   // vetëm që Swagger të tregojë fushën (opsionale)
            [FromHeader(Name = "X-Dev-UserId")] int? devHeaderUserId = null)     // po ashtu për Swagger
        {
            if (_u.UserId is null)
                return Unauthorized(new { error = "Unauthorized (use ?devUserId=... or header X-Dev-UserId in Development)" });

            // Lejohet vetëm Admin ose CompanyAdmin
            if (!(_u.Role == Role.Admin || _u.Role == Role.CompanyAdmin))
                return Forbid();

            dto.Email = dto.Email?.Trim()!;
            dto.DisplayName = dto.DisplayName?.Trim();

            // CompanyAdmin: detyro kompaninë e vet dhe ndalo krijimin e Admin
            if (_u.Role == Role.CompanyAdmin)
            {
                if (_u.CompanyId is null) return Forbid();
                dto.CompanyId ??= _u.CompanyId;

                if (Enum.TryParse<Role>(dto.Role, true, out var r) && r == Role.Admin)
                    return StatusCode(StatusCodes.Status403Forbidden, new
                    {
                        error = "Forbidden",
                        message = "CompanyAdmin cannot create Admin users."
                    });
            }

            var (created, tempPwd) = await _svc.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = created.Id }, new
            {
                created.Id,
                created.Email,
                created.DisplayName,
                created.Role,
                created.CompanyId,
                tempPassword = tempPwd
            });
        }

        // GET /api/users/{id}
        [HttpGet("{id:int}")]
        public async Task<ActionResult<UserSummaryDto>> GetById(
            [FromRoute] int id,
            [FromQuery] int? devUserId = null,
            [FromHeader(Name = "X-Dev-UserId")] int? devHeaderUserId = null)
        {
            if (_u.UserId is null)
                return Unauthorized(new { error = "Unauthorized", hint = "In Development use ?devUserId=<id> or X-Dev-UserId header." });

            var u = await _svc.GetByIdAsync(id);
            if (u is null) return NotFound();

            // Admin sheh gjithçka; të tjerët vetëm brenda kompanisë
            if (_u.Role != Role.Admin)
            {
                if (_u.CompanyId is null || u.CompanyId != _u.CompanyId)
                    return Forbid();
            }

            return Ok(u);
        }
    }
}
