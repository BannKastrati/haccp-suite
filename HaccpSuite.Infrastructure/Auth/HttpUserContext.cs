// Infrastructure/Auth/HttpUserContext.cs
using System.Security.Claims;
using HaccpSuite.Core.Auth;
using HaccpSuite.Core.Enums;
using Microsoft.AspNetCore.Http;

namespace HaccpSuite.Infrastructure.Auth
{
    public sealed class HttpUserContext : IUserContext
    {
        private readonly IHttpContextAccessor _http;
        public HttpUserContext(IHttpContextAccessor http) => _http = http;

        private ClaimsPrincipal? P => _http.HttpContext?.User;

        public int? UserId =>
            int.TryParse(P?.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : null;

        public int? CompanyId =>
            int.TryParse(P?.FindFirst("company_id")?.Value, out var id) ? id : null;

        public Role Role
        {
            get
            {
                // Lexo role nga claim-et standarde dhe një "role" custom nëse ekziston
                var roles = new List<string>();
                foreach (var c in P?.FindAll(ClaimTypes.Role) ?? Array.Empty<Claim>())
                    if (!string.IsNullOrWhiteSpace(c.Value)) roles.Add(c.Value);

                var custom = P?.FindFirst("role")?.Value;
                if (!string.IsNullOrWhiteSpace(custom)) roles.Add(custom);

                Role? best = null;
                foreach (var s in roles)
                    if (Enum.TryParse<Role>(s, true, out var r))
                        best = ChooseHigher(best, r);

                // Fallback dev-friendly (si tek implementimi yt aktual)
                return best ?? Role.Admin;
            }
        }

        public bool IsAdmin => Role == Role.Admin;
        public bool IsVerifier => Role == Role.Verifier;
        public bool IsOperator => Role == Role.Operator;

        private static Role ChooseHigher(Role? a, Role b)
        {
            if (a is null) return b;
            // Prioriteti: Operator < Verifier < CompanyAdmin < Admin
            var rank = new Dictionary<Role, int> {
                { Role.Operator, 0 }, { Role.Verifier, 1 }, { Role.CompanyAdmin, 2 }, { Role.Admin, 3 }
            };
            return rank[b] >= rank[a.Value] ? b : a.Value;
        }
    }
}
