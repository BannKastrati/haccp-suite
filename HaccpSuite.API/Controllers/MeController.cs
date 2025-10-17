using HaccpSuite.Core.Auth;
using HaccpSuite.Core.Enums;
using HaccpSuite.API.Filters;          // nëse ke DevImpersonate
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/me")]
    [AllowAnonymous]        // lejon testim pa JWT; në Dev do përdorësh ?devUserId ose header
    [DevImpersonate]        // opsionale: në Dev vendos claims nga ?devUserId/X-Dev-UserId
    public class MeController : ControllerBase
    {
        private readonly IUserContext _u;
        public MeController(IUserContext u) => _u = u;

        [HttpGet]
        public IActionResult Get([FromQuery] int? devUserId = null, [FromHeader(Name = "X-Dev-UserId")] int? devHeaderUserId = null)
        {
            // nuk i përdorim; janë vetëm që Swagger të tregojë fushat
            _ = devUserId; _ = devHeaderUserId;
            return Ok(new
            {
                userId = _u.UserId,
                companyId = _u.CompanyId,
                role = _u.Role.ToString(),
                isAdmin = _u.IsAdmin,
                isCompanyAdmin = _u.Role == Role.CompanyAdmin,
                isVerifier = _u.IsVerifier,
                isOperator = _u.IsOperator
            });
        }

    }
}
