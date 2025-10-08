// HaccpSuite.API/Filters/RequireRoleAttribute.cs
using System;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using HaccpSuite.Core.Enums;
using Microsoft.AspNetCore.Http;          // StatusCodes
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace HaccpSuite.API.Filters
{
    /// <summary>
    /// Përdorim: [RequireRole(Role.Admin)] ose [RequireRole(Role.Admin, Role.Verifier)]
    /// Nuk përdor Authorization middleware; bën verifikimin në nivel action-i.
    /// </summary>
    [AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = true, Inherited = true)]
    public sealed class RequireRoleAttribute : Attribute, IAsyncActionFilter
    {
        private readonly Role[] _allowed;

        public RequireRoleAttribute(params Role[] allowed)
            => _allowed = allowed ?? Array.Empty<Role>();

        public async Task OnActionExecutionAsync(ActionExecutingContext ctx, ActionExecutionDelegate next)
        {
            var user = ctx.HttpContext.User;

            // 401: pa autentikim
            if (user?.Identity?.IsAuthenticated != true)
            {
                ctx.Result = new ObjectResult(new
                {
                    error = "Unauthorized",
                    hint = "In Development you may use ?devUserId=1 (see DevImpersonate)."
                })
                { StatusCode = StatusCodes.Status401Unauthorized };
                return;
            }

            // Lexo rolin nga claims (mbështet si ClaimTypes.Role ashtu edhe 'role')
            var claim = user.FindFirst(ClaimTypes.Role)?.Value
                        ?? user.FindFirst("role")?.Value;

            if (!Enum.TryParse<Role>(claim, ignoreCase: true, out var userRole) ||
                !_allowed.Contains(userRole))
            {
                // 403: user i autentikuar, por pa të drejta
                ctx.Result = new ObjectResult(new
                {
                    error = "Forbidden",
                    yourRole = claim ?? "(none)",
                    allowed = _allowed.Select(r => r.ToString())
                })
                { StatusCode = StatusCodes.Status403Forbidden };
                return;
            }

            await next();
        }
    }
}
