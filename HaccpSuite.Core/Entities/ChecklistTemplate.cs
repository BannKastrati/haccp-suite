using System.ComponentModel.DataAnnotations;

namespace HaccpSuite.Core.Entities
{
    public class ChecklistTemplate
    {
        public int Id { get; set; }
        public int? CompanyId { get; set; }
        [MaxLength(200)] public string Name { get; set; } = "";
        [MaxLength(2000)] public string? Description { get; set; }
        public bool IsActive { get; set; } = true;
        public DateTime CreatedOn { get; set; } = DateTime.UtcNow;
        public int? CreatedByUserId { get; set; }

        public Company? Company { get; set; }
        public ICollection<ChecklistTemplateItem> Items { get; set; } = new List<ChecklistTemplateItem>();
    }
}
