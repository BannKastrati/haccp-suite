using System.ComponentModel.DataAnnotations;

namespace HaccpSuite.Core.DTOs.Suppliers
{
    public class SupplierCreateDto
    {
        /// <summary>Admin mund ta vendosë; për të tjerët merret nga konteksti.</summary>
        public int? CompanyId { get; set; }

        [Required, MaxLength(200)]
        public string Name { get; set; } = default!;

        [MaxLength(200)] public string? ContactName { get; set; }
        [EmailAddress, MaxLength(200)] public string? Email { get; set; }
        [MaxLength(50)] public string? Phone { get; set; }
        [MaxLength(400)] public string? Address { get; set; }
        [MaxLength(2000)] public string? Notes { get; set; }
    }
}
