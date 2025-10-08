using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.Entities
{
    public class CompanyType
    {
        public int Id { get; set; }

        public string Name { get; set; } = null!; // e.g., "Dairy", "Bakery", "Meat Products"

        public string? Description { get; set; }

        public ICollection<Company> Companies { get; set; } = new List<Company>();

    }

}
