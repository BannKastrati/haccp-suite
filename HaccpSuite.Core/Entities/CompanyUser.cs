using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.Entities
{
    public class CompanyUser
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }

        public string FullName { get; set; } = "";
        public string Email { get; set; } = "";

        public Enums.Role Role { get; set; } = Enums.Role.Operator;

        public bool IsActive { get; set; } = true;
        public DateTime CreatedAtUtc { get; set; } = DateTime.UtcNow;
        public DateTime? UpdatedAtUtc { get; set; }
        public string? PasswordHash { get; set; }
        public DateTime? PasswordUpdatedAtUtc { get; set; }

    }
}
