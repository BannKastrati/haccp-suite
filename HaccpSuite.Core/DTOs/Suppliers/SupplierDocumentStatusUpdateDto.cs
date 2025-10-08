using HaccpSuite.Core.Enums;
using System;
using System.Collections.Generic;
using System.Linq;
using System.Text;
using System.Threading.Tasks;

namespace HaccpSuite.Core.DTOs.Suppliers
{
    public sealed class SupplierDocumentStatusUpdateDto
    {
        public SupplierDocumentStatus Status { get; set; }   // "Verified" ose "Rejected"
        public string? Notes { get; set; }
    }
}
