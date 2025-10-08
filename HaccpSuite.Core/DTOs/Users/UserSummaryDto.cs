using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs.Users
{
    public class UserSummaryDto
    {
        public int Id { get; set; }
        public string Email { get; set; } = default!;
        public string? DisplayName { get; set; }
        public string Role { get; set; } = default!;
        public int? CompanyId { get; set; }
    }
}

