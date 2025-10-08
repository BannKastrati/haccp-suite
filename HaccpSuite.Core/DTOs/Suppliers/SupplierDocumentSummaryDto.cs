using HaccpSuite.Core.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs.Suppliers
{
    public class SupplierDocumentSummaryDto
    {
        public int Id { get; set; }
        public int SupplierId { get; set; }
        public SupplierDocumentType Type { get; set; }
        public SupplierDocumentStatus Status { get; set; }
        public string FileUrl { get; set; } = "";
        public DateTime UploadedAtUtc { get; set; }
        public DateTime? ExpiresOnUtc { get; set; }
        public string? Notes { get; set; }
    }
}
