using System;
using Microsoft.AspNetCore.Http; 

namespace HaccpSuite.Core.DTOs.Suppliers
{
    public sealed class SupplierDocumentUploadDto
    {
        public string? Type { get; set; }   
        public DateTime? ExpiresOnUtc { get; set; }
        public string? Notes { get; set; }
        public IFormFile? File { get; set; }        
    }
}
