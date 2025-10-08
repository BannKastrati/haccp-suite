using Microsoft.AspNetCore.Identity;
using HaccpSuite.Core.Enums;

namespace HaccpSuite.Core.Entities
{
    // Identity user with int PK; keeps your existing fields
    public class AppUser : IdentityUser<int>
    {
        public string? DisplayName { get; set; }

        // Keep your enum column for now (we'll mirror it with Identity roles later)
        public Role Role { get; set; } = Role.Operator;

        // Optional now, useful later for scoping data by company
        public int? CompanyId { get; set; }
        public Company? Company { get; set; }
    }
}
