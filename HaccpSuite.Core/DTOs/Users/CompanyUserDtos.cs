namespace HaccpSuite.Core.DTOs
{
    public record CompanyUserListItemDto(
        int Id,
        int CompanyId,
        string FullName,
        string Email,
        string Role,
        bool IsActive
    );

    public class CompanyUserCreateDto
    {
        public int? CompanyId { get; set; }   
        public string FullName { get; set; } = "";
        public string Email { get; set; } = "";
        public string? Role { get; set; }        
        public string? TempPassword { get; set; } 
    }

    public class CompanyUserUpdateDto
    {
        public string FullName { get; set; } = "";
        public bool? IsActive { get; set; }
        public string? Role { get; set; }   
    }

    public class CompanyUserResetPasswordDto
    {
        public string? NewPassword { get; set; }  // Nëse bosh dhe GenerateRandom=true, serveri gjeneron vetë
        public bool GenerateRandom { get; set; } = true;
    }
}
