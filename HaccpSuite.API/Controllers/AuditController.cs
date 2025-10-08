using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using HaccpSuite.API.Filters;
using HaccpSuite.Core.Auth;
using HaccpSuite.Core.Enums;
using HaccpSuite.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/audit")]
    [DevImpersonate]
    [Authorize]
    public sealed class AuditController : ControllerBase
    {
        private readonly ApplicationDbContext _db;
        private readonly IUserContext _user;

        public AuditController(ApplicationDbContext db, IUserContext user)
        {
            _db = db; _user = user;
        }

        // GET /api/audit?from=2025-10-01&to=2025-10-02&entityType=SupplierDocument&take=200
        [HttpGet]
        [RequireRole(Role.Verifier, Role.Admin)]
        public async Task<IActionResult> List(
            [FromQuery] DateTime? from = null,
            [FromQuery] DateTime? to = null,
            [FromQuery] string? entityType = null,
            [FromQuery] int take = 200,
            CancellationToken ct = default)
        {
            var q = _db.AuditEvents.AsNoTracking();

            // Tenant fence
            if (_user.CompanyId.HasValue)
                q = q.Where(x => x.CompanyId == _user.CompanyId);

            if (from.HasValue) q = q.Where(x => x.CreatedAtUtc >= from.Value);
            if (to.HasValue) q = q.Where(x => x.CreatedAtUtc < to.Value.AddDays(1));
            if (!string.IsNullOrWhiteSpace(entityType))
                q = q.Where(x => x.EntityType == entityType);

            take = Math.Clamp(take, 1, 500);

            var items = await q
                .OrderByDescending(x => x.CreatedAtUtc)
                .Take(take)
                .Select(x => new {
                    x.Id,
                    x.CompanyId,
                    x.UserId,
                    x.UserDisplay,
                    x.Action,
                    x.EntityType,
                    x.EntityId,
                    x.DataJson,
                    x.Ip,
                    x.CreatedAtUtc
                })
                .ToListAsync(ct);

            return Ok(new { items });
        }
    }
}
