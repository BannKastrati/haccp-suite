using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HaccpSuite.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddCompanyIdToCcp : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<int>(
                name: "CompanyId",
                table: "Ccps",
                type: "int",
                nullable: true);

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

            migrationBuilder.CreateIndex(
                name: "IX_Ccps_CompanyId",
                table: "Ccps",
                column: "CompanyId");

            migrationBuilder.AddForeignKey(
                name: "FK_Ccps_Companies_CompanyId",
                table: "Ccps",
                column: "CompanyId",
                principalTable: "Companies",
                principalColumn: "Id");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_Ccps_Companies_CompanyId",
                table: "Ccps");

            migrationBuilder.DropIndex(
                name: "IX_Ccps_CompanyId",
                table: "Ccps");

            migrationBuilder.DropColumn(
                name: "CompanyId",
                table: "Ccps");
        }
    }
}
