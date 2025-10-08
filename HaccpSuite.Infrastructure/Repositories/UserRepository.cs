using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.Infrastructure.Repositories
{
    public class UserRepository : IUserRepository
    {
        private readonly UserManager<AppUser> _users;
        private readonly RoleManager<IdentityRole<int>> _roles;
        private readonly ApplicationDbContext _db;

        public UserRepository(
            UserManager<AppUser> users,
            RoleManager<IdentityRole<int>> roles,
            ApplicationDbContext db)
        {
            _users = users;
            _roles = roles;
            _db = db;
        }

        public Task<AppUser?> FindByEmailAsync(string email) => _users.FindByEmailAsync(email);

        public async Task<AppUser?> FindByIdAsync(int id)
            => await _users.FindByIdAsync(id.ToString());

        public IQueryable<AppUser> UsersNoTracking() => _db.Users.AsNoTracking();

        public Task<bool> RoleExistsAsync(string roleName) => _roles.RoleExistsAsync(roleName);

        public async Task EnsureRoleExistsAsync(string roleName)
        {
            if (!await _roles.RoleExistsAsync(roleName))
                await _roles.CreateAsync(new IdentityRole<int>(roleName));
        }

        public Task<IdentityResult> CreateAsync(AppUser user, string password)
            => _users.CreateAsync(user, password);

        public Task<IdentityResult> AddToRoleAsync(AppUser user, string roleName)
            => _users.AddToRoleAsync(user, roleName);
    }
}
