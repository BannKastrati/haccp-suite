using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace HaccpSuite.Core.Entities
{
    public class Company
    {
        public int Id { get; set; }

        [Required]
        public string Name { get; set; } = null!;

        public string? Description { get; set; }

        // Foreign key to CompanyType
        public int CompanyTypeId { get; set; }

        [ForeignKey("CompanyTypeId")]
        public CompanyType CompanyType { get; set; } = null!;
        public ICollection<AppUser> Users { get; set; } = new List<AppUser>();
    }
}
