using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs.Suppliers
{
    public class SupplierListItemDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string Name { get; set; } = default!;
        public string? ContactName { get; set; }
        public string? Email { get; set; }
        public string ApprovalStatus { get; set; } = "Pending";
        public int ItemsCount { get; set; }
        public int DocumentsCount { get; set; }
    }
}

