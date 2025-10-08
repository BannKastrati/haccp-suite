using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Identity;
using Microsoft.IdentityModel.Tokens;
using Microsoft.Extensions.Configuration;


namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AuthController : ControllerBase
    {
        private readonly SignInManager<AppUser> _signIn;
        private readonly UserManager<AppUser> _users;
        private readonly IConfiguration _cfg;

        public AuthController(SignInManager<AppUser> signIn, UserManager<AppUser> users, IConfiguration cfg)
        {
            _signIn = signIn;
            _users = users;
            _cfg = cfg;
        }

        [HttpPost("login")]
        [AllowAnonymous]
        public async Task<IActionResult> Login([FromBody] LoginDto dto)
        {
            // try by email, then username
            var user = await _users.FindByEmailAsync(dto.Email)
                       ?? await _users.FindByNameAsync(dto.Email);
            if (user is null)
                return Unauthorized("Invalid credentials");

            var result = await _signIn.CheckPasswordSignInAsync(user, dto.Password, lockoutOnFailure: true);
            if (!result.Succeeded)
                return Unauthorized("Invalid credentials");

            var roles = await _users.GetRolesAsync(user);
            var token = GenerateJwt(user, roles);

            return Ok(new
            {
                token,
                user = new
                {
                    id = user.Id,
                    email = user.Email,
                    displayName = user.DisplayName,
                    roles,
                    roleLevel = (int)user.Role,            // 0 Operator, 1 Verifier, 2 Admin
                    companyId = user.CompanyId
                }
            });
        }

        [HttpGet("me")]
        [Authorize]
        public IActionResult Me()
        {
            return Ok(new
            {
                id = User.FindFirstValue(ClaimTypes.NameIdentifier),
                email = User.FindFirstValue(ClaimTypes.Email),
                roles = User.FindAll(ClaimTypes.Role).Select(r => r.Value).ToArray(),
                companyId = User.FindFirst("company_id")?.Value
            });
        }

        private string GenerateJwt(AppUser user, IList<string> roles)
        {
            var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_cfg["Jwt:Key"]!));
            var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

            var claims = new List<Claim>
            {
                new(ClaimTypes.NameIdentifier, user.Id.ToString()),
                new(ClaimTypes.Name, user.UserName ?? user.Email ?? string.Empty),
                new(ClaimTypes.Email, user.Email ?? string.Empty),
                new("role_level", ((int)user.Role).ToString()) // your enum as a numeric claim
            };

            if (user.CompanyId.HasValue)
                claims.Add(new Claim("company_id", user.CompanyId.Value.ToString()));

            // Identity role claims ("Admin" / "Verifier" / "Operator")
            foreach (var r in roles)
                claims.Add(new Claim(ClaimTypes.Role, r));

            var token = new JwtSecurityToken(
                issuer: _cfg["Jwt:Issuer"],
                audience: _cfg["Jwt:Audience"],
                claims: claims,
                expires: DateTime.UtcNow.AddHours(8),
                signingCredentials: creds
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }
    }
}
