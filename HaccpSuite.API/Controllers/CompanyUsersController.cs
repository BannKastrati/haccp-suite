using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

using HaccpSuite.API.Filters;
using HaccpSuite.Core.Auth;
using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Enums;
using HaccpSuite.Infrastructure.Data;

using System.Security.Cryptography;
using System.Text;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    [DevImpersonate]
    [Authorize]
    public class CompanyUsersController : ControllerBase
    {
        private readonly ApplicationDbContext _db;
        private readonly IUserContext _user;

        public CompanyUsersController(ApplicationDbContext db, IUserContext user)
        {
            _db = db;
            _user = user;
        }

        // -------- Helpers --------
        private static string HashPassword(string password)
            => BCrypt.Net.BCrypt.HashPassword(password, workFactor: 12);

        private static string GenerateTempPassword(int length = 10)
        {
            const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@$?";
            using var rng = RandomNumberGenerator.Create();
            var bytes = new byte[length];
            rng.GetBytes(bytes);
            var sb = new StringBuilder(length);
            for (int i = 0; i < length; i++) sb.Append(chars[bytes[i] % chars.Length]);
            return sb.ToString();
        }

        private static CompanyUserListItemDto ToListDto(CompanyUser u) =>
            new(u.Id, u.CompanyId, u.FullName, u.Email, u.Role.ToString(), u.IsActive);

        // -------- List (search + paging) --------
        // GET /api/companyusers?search=&page=1&pageSize=20
        [HttpGet]
        [RequireRole(Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> List(
            [FromQuery] string? search,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20,
            [FromQuery] int? companyId = null,
            CancellationToken ct = default)
        {
            page = Math.Max(1, page);
            pageSize = Math.Clamp(pageSize, 1, 100);

            var q = _db.CompanyUsers.AsNoTracking();

            // Scoping
            if (_user.Role is Role.CompanyAdmin or Role.Verifier)
            {
                if (!_user.CompanyId.HasValue) return Forbid();
                q = q.Where(x => x.CompanyId == _user.CompanyId.Value);
            }
            else if (_user.Role is Role.Admin && companyId.HasValue)
            {
                q = q.Where(x => x.CompanyId == companyId.Value);
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim().ToLower();
                q = q.Where(x => x.FullName.ToLower().Contains(s) || x.Email.ToLower().Contains(s));
            }

            var total = await q.CountAsync(ct);
            var items = await q.OrderBy(x => x.FullName)
                               .Skip((page - 1) * pageSize)
                               .Take(pageSize)
                               .Select(x => ToListDto(x))
                               .ToListAsync(ct);

            return Ok(new { items, total, page, pageSize });
        }

        // -------- Get by id --------
        // GET /api/companyusers/{id}
        [HttpGet("{id:int}")]
        [RequireRole(Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> Get(int id, CancellationToken ct)
        {
            var u = await _db.CompanyUsers.FindAsync(new object[] { id }, ct);
            if (u == null) return NotFound();
            if (_user.Role is Role.CompanyAdmin or Role.Verifier
                && _user.CompanyId != u.CompanyId) return Forbid();

            return Ok(ToListDto(u));
        }

        // -------- Create (default role = Operator for CompanyAdmin) --------
        // POST /api/companyusers
        [HttpPost]
        [RequireRole(Role.CompanyAdmin, Role.Admin)]
        public async Task<IActionResult> Create([FromBody] CompanyUserCreateDto dto, CancellationToken ct)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);

            var companyId = _user.Role == Role.CompanyAdmin
                ? _user.CompanyId ?? 0
                : (dto.CompanyId ?? 0);
            if (companyId <= 0) return BadRequest("CompanyId required.");

            if (string.IsNullOrWhiteSpace(dto.FullName)) return BadRequest("FullName is required.");
            if (string.IsNullOrWhiteSpace(dto.Email)) return BadRequest("Email is required.");

            var email = dto.Email.Trim().ToLower();

            // Role
            var role = Role.Operator; // default (CompanyAdmin nuk mund të caktojë tjetër)
            if (_user.Role == Role.Admin && !string.IsNullOrWhiteSpace(dto.Role)
                && Enum.TryParse<Role>(dto.Role, true, out var parsed))
            {
                role = parsed;
            }

            // Password (temp or generated)
            var plain = !string.IsNullOrWhiteSpace(dto.TempPassword) ? dto.TempPassword!.Trim() : GenerateTempPassword();
            var hash = HashPassword(plain);

            var entity = new CompanyUser
            {
                CompanyId = companyId,
                FullName = dto.FullName.Trim(),
                Email = email,
                Role = role,
                IsActive = true,
                PasswordHash = hash,
                PasswordUpdatedAtUtc = DateTime.UtcNow
            };

            _db.CompanyUsers.Add(entity);
            try
            {
                await _db.SaveChangesAsync(ct);
            }
            catch (DbUpdateException)
            {
                // Ka gjasa për shkelje të indeksit unik (CompanyId, Email)
                var dup = await _db.CompanyUsers.AsNoTracking()
                              .AnyAsync(x => x.CompanyId == companyId && x.Email == email, ct);
                if (dup) return Conflict("A user with this email already exists for this company.");
                throw;
            }

            return CreatedAtAction(nameof(Get), new { id = entity.Id }, new { id = entity.Id, tempPassword = plain });
        }

        // -------- Update --------
        // PUT /api/companyusers/{id}
        [HttpPut("{id:int}")]
        [RequireRole(Role.CompanyAdmin, Role.Admin)]
        public async Task<IActionResult> Update(int id, [FromBody] CompanyUserUpdateDto dto, CancellationToken ct)
        {
            var u = await _db.CompanyUsers.FindAsync(new object[] { id }, ct);
            if (u == null) return NotFound();
            if (_user.Role == Role.CompanyAdmin && _user.CompanyId != u.CompanyId) return Forbid();

            if (!string.IsNullOrWhiteSpace(dto.FullName))
                u.FullName = dto.FullName.Trim();

            if (dto.IsActive.HasValue)
                u.IsActive = dto.IsActive.Value;

            if (_user.Role == Role.Admin && !string.IsNullOrWhiteSpace(dto.Role)
                && Enum.TryParse<Role>(dto.Role, true, out var parsed))
            {
                u.Role = parsed; // vetëm Admin mund të ndryshojë rolin
            }

            u.UpdatedAtUtc = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
            return NoContent();
        }

        // -------- Activate / Deactivate --------
        [HttpPost("{id:int}/activate")]
        [RequireRole(Role.CompanyAdmin, Role.Admin)]
        public async Task<IActionResult> Activate(int id, CancellationToken ct)
        {
            var u = await _db.CompanyUsers.FindAsync(new object[] { id }, ct);
            if (u == null) return NotFound();
            if (_user.Role == Role.CompanyAdmin && _user.CompanyId != u.CompanyId) return Forbid();
            u.IsActive = true; u.UpdatedAtUtc = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
            return NoContent();
        }

        [HttpPost("{id:int}/deactivate")]
        [RequireRole(Role.CompanyAdmin, Role.Admin)]
        public async Task<IActionResult> Deactivate(int id, CancellationToken ct)
        {
            var u = await _db.CompanyUsers.FindAsync(new object[] { id }, ct);
            if (u == null) return NotFound();
            if (_user.Role == Role.CompanyAdmin && _user.CompanyId != u.CompanyId) return Forbid();
            u.IsActive = false; u.UpdatedAtUtc = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
            return NoContent();
        }

        // -------- Reset password (returns temp password ONCE) --------
        // POST /api/companyusers/{id}/reset-password
        [HttpPost("{id:int}/reset-password")]
        [RequireRole(Role.CompanyAdmin, Role.Admin)]
        public async Task<IActionResult> ResetPassword(int id, [FromBody] CompanyUserResetPasswordDto dto, CancellationToken ct)
        {
            var u = await _db.CompanyUsers.FindAsync(new object[] { id }, ct);
            if (u == null) return NotFound();
            if (_user.Role == Role.CompanyAdmin && _user.CompanyId != u.CompanyId) return Forbid();

            var newPlain = !string.IsNullOrWhiteSpace(dto?.NewPassword)
                ? dto!.NewPassword!.Trim()
                : GenerateTempPassword();

            u.PasswordHash = HashPassword(newPlain);
            u.PasswordUpdatedAtUtc = DateTime.UtcNow;

            await _db.SaveChangesAsync(ct);
            return Ok(new { id = u.Id, tempPassword = newPlain });
        }
    }
}
