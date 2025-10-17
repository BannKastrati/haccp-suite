using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace HaccpSuite.Infrastructure.Migrations
{
    /// <inheritdoc />
    public partial class AddingCompanyIdatInventoryItem : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // 1) Shto kolonën si nullable që të lejojmë backfill
            migrationBuilder.AddColumn<int>(
                name: "CompanyId",
                table: "InventoryItems",
                type: "int",
                nullable: true);

            // 2) Backfill: cakto CompanyId për rreshtat ekzistues
            //    KËTU po i vendosim te kompania me Id = 1 (FreshMilk Ltd nga seed-i yt).
            //    Nëse preferon 2 (MeatPro) ose një tjetër, ndrysho vlerën.
            migrationBuilder.Sql(@"
        UPDATE i
        SET CompanyId = 1
        FROM InventoryItems i
        WHERE i.CompanyId IS NULL
           OR NOT EXISTS (SELECT 1 FROM Companies c WHERE c.Id = i.CompanyId);
    ");

            // 3) Bëje kolonen NOT NULL pasi u mbushën vlerat
            migrationBuilder.AlterColumn<int>(
                name: "CompanyId",
                table: "InventoryItems",
                type: "int",
                nullable: false,
                oldClrType: typeof(int),
                oldType: "int",
                oldNullable: true);

            // 4) Index + Foreign Key (Restrict)
            migrationBuilder.CreateIndex(
                name: "IX_InventoryItems_CompanyId",
                table: "InventoryItems",
                column: "CompanyId");

            migrationBuilder.AddForeignKey(
                name: "FK_InventoryItems_Companies_CompanyId",
                table: "InventoryItems",
                column: "CompanyId",
                principalTable: "Companies",
                principalColumn: "Id",
                onDelete: ReferentialAction.Restrict);
        }


        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_InventoryItems_Companies_CompanyId",
                table: "InventoryItems");

            migrationBuilder.DropIndex(
                name: "IX_InventoryItems_CompanyId",
                table: "InventoryItems");

            migrationBuilder.DropColumn(
                name: "CompanyId",
                table: "InventoryItems");

            migrationBuilder.UpdateData(
                table: "AspNetUsers",
                keyColumn: "Id",
                keyValue: 1,
                column: "ConcurrencyStamp",
                value: "4ebdf2c3-1131-4ba0-835a-cb4ff4390dc9");

            migrationBuilder.UpdateData(
                table: "AspNetUsers",
                keyColumn: "Id",
                keyValue: 2,
                column: "ConcurrencyStamp",
                value: "490b0e50-50a5-4aee-907d-15057243593b");

            migrationBuilder.UpdateData(
                table: "AspNetUsers",
                keyColumn: "Id",
                keyValue: 3,
                column: "ConcurrencyStamp",
                value: "ab086a8f-2dc3-4ac7-91d3-bb0afc048c50");
        }
    }
}
