// HaccpSuite.API/Filters/DevImpersonateAttribute.cs
using System;
using System.Collections.Generic;
using System.Linq;
using System.Security.Claims;
using System.Threading.Tasks;
using HaccpSuite.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;

namespace HaccpSuite.API.Filters
{
    /// <summary>
    /// Dev-only impersonation: lejon ?devUserId=ID ose Header: X-Dev-UserId: ID
    /// Vetëm në Development dhe vetëm nëse kërkesa NUK është tashmë e autentikuar.
    /// </summary>
    [AttributeUsage(AttributeTargets.Class | AttributeTargets.Method, AllowMultiple = false, Inherited = true)]
    public sealed class DevImpersonateAttribute : Attribute, IAsyncActionFilter
    {
        public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
        {
            var http = context.HttpContext;

            // Vetëm në Development
            var env = http.RequestServices.GetRequiredService<IHostEnvironment>();
            if (!env.IsDevelopment())
            {
                await next();
                return;
            }

            // Nëse është tashmë i autentikuar (JWT/cookie), mos bëj asgjë
            if (http.User?.Identity?.IsAuthenticated == true)
            {
                await next();
                return;
            }

            // Merr userId nga header ose query
            var raw = http.Request.Headers["X-Dev-UserId"].FirstOrDefault()
                      ?? http.Request.Query["devUserId"].FirstOrDefault();

            if (!int.TryParse(raw, out var userId) || userId <= 0)
            {
                await next();
                return;
            }

            // Gjej përdoruesin
            var db = http.RequestServices.GetRequiredService<ApplicationDbContext>();
            var user = await db.Users.AsNoTracking().FirstOrDefaultAsync(u => u.Id == userId);
            if (user is null)
            {
                await next();
                return;
            }

            // Krijo një principal minimal me claims bazë
            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new(ClaimTypes.Name, user.UserName ?? user.Email ?? $"user#{user.Id}"),
                new(ClaimTypes.Email, user.Email ?? string.Empty),
                new(ClaimTypes.Role, user.Role.ToString())
            };

            if (user.CompanyId.HasValue)
                claims.Add(new Claim("company_id", user.CompanyId.Value.ToString()));

            http.User = new ClaimsPrincipal(new ClaimsIdentity(claims, authenticationType: "DevImpersonation"));

            await next();
        }
    }
}
