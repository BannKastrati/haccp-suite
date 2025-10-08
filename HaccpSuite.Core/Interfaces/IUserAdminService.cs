using HaccpSuite.Core.DTOs.Users;

namespace HaccpSuite.Core.Interfaces
{
    public interface IUserAdminService
    {
        /// <summary>Creates a user; returns (user summary, tempPassword if generated)</summary>
        Task<(UserSummaryDto User, string? TempPassword)> CreateAsync(CreateUserDto dto);

        Task<UserSummaryDto?> GetByIdAsync(int id);

        /// <summary>List users; optional filters by role and companyId</summary>
        Task<IReadOnlyList<UserSummaryDto>> ListAsync(string? role = null, int? companyId = null);
    }
}
