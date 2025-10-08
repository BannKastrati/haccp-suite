using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HaccpSuite.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddCompanyIdatHazard : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1) Add column with a safe default = 1 (FreshMilk Ltd)
            migrationBuilder.AddColumn<int>(
                name: "CompanyId",
                table: "Hazards",
                type: "int",
                nullable: false,
                defaultValue: 1);

            // 2) Normalize any existing rows (defensive, in case default was 0/NULL somewhere)
            migrationBuilder.Sql(@"
        UPDATE H
        SET CompanyId = 1
        FROM Hazards H
        WHERE H.CompanyId IS NULL
           OR H.CompanyId NOT IN (SELECT Id FROM Companies);
    ");

            // 3) Create index
            migrationBuilder.CreateIndex(
                name: "IX_Hazards_CompanyId",
                table: "Hazards",
                column: "CompanyId");

            // 4) Add FK (Restrict delete is fine; use Cascade only if you want hazards deleted with company)
            migrationBuilder.AddForeignKey(
                name: "FK_Hazards_Companies_CompanyId",
                table: "Hazards",
                column: "CompanyId",
                principalTable: "Companies",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }


        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Hazards_Companies_CompanyId",
                table: "Hazards");

            migrationBuilder.DropIndex(
                name: "IX_Hazards_CompanyId",
                table: "Hazards");

            migrationBuilder.DropIndex(
                name: "IX_Hazards_CompanyId_CreatedOn",
                table: "Hazards");

            migrationBuilder.DropIndex(
                name: "IX_Ccps_CompanyId_CreatedOn",
                table: "Ccps");

            migrationBuilder.DropColumn(
                name: "CompanyId",
                table: "Hazards");

            migrationBuilder.UpdateData(
                table: "Ccps",
                keyColumn: "Id",
                keyValue: 1,
                column: "CompanyId",
                value: null);

            migrationBuilder.UpdateData(
                table: "Ccps",
                keyColumn: "Id",
                keyValue: 2,
                column: "CompanyId",
                value: null);
        }
    }
}
