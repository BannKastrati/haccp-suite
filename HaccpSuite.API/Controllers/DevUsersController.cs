using System.Security.Claims;                 
using HaccpSuite.API.Filters;                 
using HaccpSuite.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/dev/users")]
    [DevImpersonate] // reads X-Dev-UserId and sets HttpContext.User
    [Authorize(Roles = "Admin")]
    public class DevUsersController : ControllerBase
    {
        private readonly ApplicationDbContext _db;
        public DevUsersController(ApplicationDbContext db) => _db = db;

        // existing: list seeded users
        [HttpGet]
        public async Task<IActionResult> Get() =>
            Ok(await _db.Users.AsNoTracking().ToListAsync());

        [HttpGet("~/api/debug/whoami")]
        [AllowAnonymous] // ← kjo anashkalon [Authorize] e klasës
        public async Task<IActionResult> WhoAmI([FromQuery] int? devUserId = null)
        {
            // 1) merre userId nga claims ose nga query (dev)
            var idClaim = User.FindFirstValue(ClaimTypes.NameIdentifier);
            int uid = 0;
            _ = int.TryParse(idClaim, out uid);
            if (uid == 0 && devUserId.HasValue) uid = devUserId.Value;

            if (uid == 0)
                return Ok(new { message = "No user bound. Use ?devUserId=<id> in DEV or login with JWT." });

            // 2) lexo user-in nga DB
            var user = await _db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == uid);
            if (user == null) return NotFound(new { message = $"User {uid} not found." });

            // 3) lexo rolet e Identity
            var identityRoles = await (from ur in _db.UserRoles
                                       join r in _db.Roles on ur.RoleId equals r.Id
                                       where ur.UserId == user.Id
                                       select r.Name).ToListAsync();

            // 4) kthe info
            return Ok(new
            {
                userId = user.Id,
                email = user.Email,
                displayName = user.DisplayName,
                companyId = user.CompanyId,
                enumRole = user.Role.ToString(),
                identityRoles
            });
        }
    }
}
