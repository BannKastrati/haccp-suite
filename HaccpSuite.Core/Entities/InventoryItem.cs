using System;

namespace HaccpSuite.Core.Entities
{
    public class InventoryItem
    {
        public int Id { get; set; }
        public string ProductName { get; set; } = string.Empty;
        public string BatchNumber { get; set; } = string.Empty;
        public int Quantity { get; set; }
        public string Location { get; set; } = string.Empty;
        public DateTime ExpirationDate { get; set; }
        public DateTime DateReceived { get; set; }
        public DateTime? DateShipped { get; set; }
        public int CompanyId { get; set; }
        public Company Company { get; set; } = null!;
    }
}
