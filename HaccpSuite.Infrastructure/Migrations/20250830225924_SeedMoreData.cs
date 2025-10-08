using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace HaccpSuite.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class SeedMoreData : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.InsertData(
                table: "Companies",
                columns: new[] { "Id", "CompanyTypeId", "Description", "Name" },
                values: new object[,]
                {
                    { 1, 1, "Leading dairy producer", "FreshMilk Ltd" },
                    { 2, 2, "Quality meat processing", "MeatPro" }
                });

            migrationBuilder.InsertData(
                table: "Hazards",
                columns: new[] { "Id", "Description", "Likelihood", "Name", "Severity", "Type" },
                values: new object[,]
                {
                    { 1, "Risk of fire in warehouse", 2, "Fire", 5, "Physical" },
                    { 2, "Wet floors in production area", 3, "Slippery Floor", 3, "Physical" },
                    { 3, "Unprotected chemical handling", 2, "Chemical Exposure", 4, "Chemical" }
                });

            migrationBuilder.InsertData(
                table: "Ccps",
                columns: new[] { "Id", "CorrectiveAction", "CriticalLimit", "Description", "HazardId", "MonitoringProcedure", "Name" },
                values: new object[,]
                {
                    { 1, "Discard unsafe food", "5°C", "Ensure storage below 5°C", 1, "Check temperature every 2 hours", "Temperature Control" },
                    { 2, "Dry floor immediately", "No water on floor", "Prevent accidents on wet floors", 2, "Hourly cleaning checks", "Spillage Control" }
                });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DeleteData(
                table: "Ccps",
                keyColumn: "Id",
                keyValue: 1);

            migrationBuilder.DeleteData(
                table: "Ccps",
                keyColumn: "Id",
                keyValue: 2);

            migrationBuilder.DeleteData(
                table: "Companies",
                keyColumn: "Id",
                keyValue: 1);

            migrationBuilder.DeleteData(
                table: "Companies",
                keyColumn: "Id",
                keyValue: 2);

            migrationBuilder.DeleteData(
                table: "Hazards",
                keyColumn: "Id",
                keyValue: 3);

            migrationBuilder.DeleteData(
                table: "Hazards",
                keyColumn: "Id",
                keyValue: 1);

            migrationBuilder.DeleteData(
                table: "Hazards",
                keyColumn: "Id",
                keyValue: 2);
        }
    }
}
