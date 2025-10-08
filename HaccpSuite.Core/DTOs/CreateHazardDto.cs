namespace HaccpSuite.Core.DTOs
{
    public class CreateHazardDto
    {
        // OPTIONAL: serveri e plotëson nga përdoruesi i loguar nëse mungon
        public int? CompanyId { get; set; }

        public string Name { get; set; } = "";
        public string Type { get; set; } = "Biological";
        public string? Description { get; set; }
        public int Severity { get; set; }
        public int Likelihood { get; set; }
    }
}
