using HaccpSuite.Core.Entities;
using Microsoft.AspNetCore.Identity;
using System.Linq.Expressions;

namespace HaccpSuite.Core.Interfaces
{
    public interface IUserRepository
    {
        Task<AppUser?> FindByEmailAsync(string email);
        Task<AppUser?> FindByIdAsync(int id);

        IQueryable<AppUser> UsersNoTracking();

        Task<bool> RoleExistsAsync(string roleName);
        Task EnsureRoleExistsAsync(string roleName);

        Task<IdentityResult> CreateAsync(AppUser user, string password);
        Task<IdentityResult> AddToRoleAsync(AppUser user, string roleName);
    }
}
