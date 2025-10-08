namespace HaccpSuite.Core.Entities;

public class Hazard
{
    public int Id { get; set; }

    // Basic info
    public string Name { get; set; } = default!;     // e.g., "Listeria"
    public string Type { get; set; } = default!;     // Biological | Chemical | Physical
    public string? Description { get; set; }

    // Simple risk scoring (1–5 each)
    public int Severity { get; set; }
    public int Likelihood { get; set; }

    public int CompanyId { get; set; }
    public Company Company { get; set; } = null!;

    // Convenience property (calculated)
    public int RiskScore => Severity * Likelihood;
    public DateTime CreatedOn { get; set; } = DateTime.UtcNow;
}
