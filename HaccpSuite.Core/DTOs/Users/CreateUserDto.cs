using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs.Users
{
    public class CreateUserDto
    {
        public string Email { get; set; } = default!;
        public string? DisplayName { get; set; }
        // "Admin" | "Verifier" | "Operator"
        public string Role { get; set; } = default!;
        // Required when Role == "Operator"
        public int? CompanyId { get; set; }
        // Optional; if null we generate a temp password
        public string? Password { get; set; }
    }
}

