using System;
using System.Collections.Generic;

namespace HaccpSuite.Core.DTOs.Suppliers
{
    public class SupplierDetailDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string CompanyName { get; set; } = "";
        public string Name { get; set; } = "";
        public string? ContactName { get; set; }
        public string? Email { get; set; }
        public string? Phone { get; set; }
        public string? Address { get; set; }
        public string? Notes { get; set; }

        public string ApprovalStatus { get; set; } = "";
        public int ItemsCount { get; set; }
        public int DocumentsCount { get; set; }

        public List<SupplierDocumentDto> Documents { get; set; } = new();
    }
}