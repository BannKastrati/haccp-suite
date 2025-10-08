using System;

namespace HaccpSuite.Core.Entities
{
    public class SupplierItem
    {
        public int Id { get; set; }

        // Tenant + parent
        public int CompanyId { get; set; }

        public int SupplierId { get; set; }
        public Supplier Supplier { get; set; } = default!;

        public string Name { get; set; } = default!;
        public string? Sku { get; set; }
        public string? IngredientCode { get; set; }

        public bool IsApproved { get; set; }
        public DateTime? ApprovedOnUtc { get; set; }
        public DateTime CreatedOnUtc { get; set; }
    }
}
