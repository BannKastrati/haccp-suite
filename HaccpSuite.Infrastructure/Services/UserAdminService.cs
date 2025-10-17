using System.Security.Cryptography;
using System.Text;
using HaccpSuite.Core.DTOs.Users;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Interfaces;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.Infrastructure.Services
{
    public class UserAdminService : IUserAdminService
    {
        private readonly IUserRepository _repo;

        public UserAdminService(IUserRepository repo)
        {
            _repo = repo;
        }

        public async Task<(UserSummaryDto User, string? TempPassword)> CreateAsync(CreateUserDto dto)
        {
            if (!Enum.TryParse<Role>(dto.Role, true, out var roleEnum))
                throw new InvalidOperationException("Role must be one of: Admin, Verifier, Operator.");

            if ((roleEnum == Role.Operator || roleEnum == Role.Verifier || roleEnum == Role.CompanyAdmin) && dto.CompanyId is null)
                throw new InvalidOperationException("CompanyId is required for Operator/Verifier/CompanyAdmin.");


            if (await _repo.FindByEmailAsync(dto.Email) is not null)
                throw new InvalidOperationException("A user with that email already exists.");

            var roleName = roleEnum.ToString();
            await _repo.EnsureRoleExistsAsync(roleName);

            var user = new AppUser
            {
                UserName = dto.Email,
                Email = dto.Email,
                EmailConfirmed = true,
                DisplayName = dto.DisplayName,
                Role = roleEnum,
                CompanyId = dto.CompanyId
            };

            var password = string.IsNullOrWhiteSpace(dto.Password)
                ? GenerateTempPassword()
                : dto.Password!;

            var createRes = await _repo.CreateAsync(user, password);
            if (!createRes.Succeeded)
                throw new InvalidOperationException(string.Join("; ", createRes.Errors.Select(e => e.Description)));

            var roleRes = await _repo.AddToRoleAsync(user, roleName);
            if (!roleRes.Succeeded)
                throw new InvalidOperationException(string.Join("; ", roleRes.Errors.Select(e => e.Description)));

            return (ToSummary(user), string.IsNullOrWhiteSpace(dto.Password) ? password : null);
        }

        public async Task<UserSummaryDto?> GetByIdAsync(int id)
        {
            var u = await _repo.FindByIdAsync(id);
            return u == null ? null : ToSummary(u);
        }

        public async Task<IReadOnlyList<UserSummaryDto>> ListAsync(string? role = null, int? companyId = null)
        {
            var q = _repo.UsersNoTracking();

            if (!string.IsNullOrWhiteSpace(role) && Enum.TryParse<Role>(role, true, out var r))
                q = q.Where(u => u.Role == r);

            if (companyId is not null)
                q = q.Where(u => u.CompanyId == companyId);

            var rows = await q
                .OrderBy(u => u.Email)
                .Select(u => new UserSummaryDto
                {
                    Id = u.Id,
                    Email = u.Email!,
                    DisplayName = u.DisplayName,
                    Role = u.Role.ToString(),
                    CompanyId = u.CompanyId
                })
                .ToListAsync();

            return rows;
        }

        private static UserSummaryDto ToSummary(AppUser u) => new()
        {
            Id = u.Id,
            Email = u.Email!,
            DisplayName = u.DisplayName,
            Role = u.Role.ToString(),
            CompanyId = u.CompanyId
        };

        private static string GenerateTempPassword()
        {
            const string chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789@$!?#";
            var rng = RandomNumberGenerator.Create();
            var bytes = new byte[12];
            rng.GetBytes(bytes);
            var sb = new StringBuilder(12);
            foreach (var b in bytes) sb.Append(chars[b % chars.Length]);
            return sb.ToString();
        }
    }
}
