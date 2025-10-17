using System;
using System.Linq;
using HaccpSuite.Core.Auth;
using HaccpSuite.Core.Enums;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.DependencyInjection;

namespace HaccpSuite.API.Filters
{
    /// Përdorim:
    ///   [RequireRole()]                              -> mjafton të jesh "i loguar" (edhe me ?devUserId)
    ///   [RequireRole(Role.CompanyAdmin, Role.Admin)] -> kërkon njërin nga këta role (Admin lejohet gjithmonë)
    [AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = false, Inherited = true)]
    public sealed class RequireRoleAttribute : Attribute, IAuthorizationFilter
    {
        private readonly Role[] _allowed;
        public RequireRoleAttribute(params Role[] allowed) => _allowed = allowed ?? Array.Empty<Role>();

        public void OnAuthorization(AuthorizationFilterContext ctx)
        {
            var u = ctx.HttpContext.RequestServices.GetRequiredService<IUserContext>();

            // 401 nëse nuk ka user fare (as JWT, as ?devUserId / header)
            if (u.UserId is null)
            {
                ctx.Result = new ObjectResult(new
                {
                    error = "Unauthorized",
                    hint = "In Development you may use ?devUserId=<id>."
                })
                { StatusCode = StatusCodes.Status401Unauthorized };
                return;
            }

            // Pa parametra -> mjafton autentikimi
            if (_allowed.Length == 0) return;

            // Admin lejohet gjithmonë
            if (u.Role == Role.Admin) return;

            // Përndryshe, duhet të jetë në listën e lejuar
            if (!_allowed.Contains(u.Role))
            {
                ctx.Result = new ObjectResult(new
                {
                    error = "Forbidden",
                    yourRole = u.Role.ToString(),
                    allowed = _allowed.Select(r => r.ToString())
                })
                { StatusCode = StatusCodes.Status403Forbidden };
            }
        }
    }
}
