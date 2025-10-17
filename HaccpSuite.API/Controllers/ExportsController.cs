// HaccpSuite.API/Controllers/ExportsController.cs
using System;
using System.IO;
using System.Linq;
using System.Threading.Tasks;
using ClosedXML.Excel;
using HaccpSuite.API.Filters;
using HaccpSuite.Core.Auth;
using HaccpSuite.Core.Enums;
using HaccpSuite.Infrastructure.Data;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

// PDF
using QuestPDF.Fluent;
using QuestPDF.Helpers;
using QuestPDF.Infrastructure;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/exports")]
    [AllowAnonymous]      // lejon thirrje nga UI/Swagger në Dev
    [DevImpersonate]      // lejon ?devUserId / X-Dev-UserId të vendosë user-in para kontrollit
    public class ExportsController : ControllerBase
    {
        private readonly ApplicationDbContext _db;
        private readonly IUserContext _u;

        public ExportsController(ApplicationDbContext db, IUserContext u)
        {
            _db = db;
            _u = u;
        }

        // --------- DTO-t e filtrimit ---------
        public class SupplierFilterDto
        {
            public string? Search { get; set; }
            public SupplierApprovalStatus? Status { get; set; }
            public DateTime? FromUtc { get; set; }
            public DateTime? ToUtc { get; set; }
        }

        public class HazardFilterDto
        {
            public string? Search { get; set; }
            public DateTime? FromUtc { get; set; }
            public DateTime? ToUtc { get; set; }
        }

        public class InventoryFilterDto
        {
            public string? Search { get; set; }
            public string? Location { get; set; }   // opsionale
            public DateTime? FromUtc { get; set; }  // mbi Created/Updated
            public DateTime? ToUtc { get; set; }
            public string? Status { get; set; }     // "expired|soon|ok|unknown" (opsionale; shpjegim poshtë)
        }

        // ===================== SUPPLIERS.xlsx =====================
        [HttpGet("suppliers.xlsx")]
        public async Task<IActionResult> SuppliersXlsx(
            [FromQuery] SupplierFilterDto f,
            [FromQuery] int? devUserId = null,                                // vetëm që UI/Swagger ta tregojë
            [FromHeader(Name = "X-Dev-UserId")] int? devHeaderUserId = null)
        {
            // --- auth & role check (brenda metodës) ---
            if (_u.UserId is null)
                return Unauthorized(new { error = "Unauthorized", hint = "Use ?devUserId=<id> in Development." });

            // lejo vetëm Verifier / CompanyAdmin / Admin
            if (!(_u.Role == Role.Verifier || _u.Role == Role.CompanyAdmin || _u.Role == Role.Admin))
                return Forbid();

            var q = _db.Suppliers.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(f.Search))
                q = q.Where(s => s.Name.Contains(f.Search));

            if (f.Status.HasValue)
                q = q.Where(s => s.ApprovalStatus == f.Status.Value);

            if (f.FromUtc.HasValue)
                q = q.Where(s => s.CreatedOnUtc >= f.FromUtc.Value);

            if (f.ToUtc.HasValue)
                q = q.Where(s => s.CreatedOnUtc < f.ToUtc.Value);

            var rows = await q
                .OrderBy(s => s.Name)
                .Select(s => new { s.Id, s.Name, s.ApprovalStatus, s.CreatedOnUtc })
                .ToListAsync();

            using var wb = new XLWorkbook();
            var ws = wb.Worksheets.Add("Suppliers");
            ws.Cell(1, 1).InsertTable(rows, "Suppliers", true);
            ws.Columns().AdjustToContents();

            using var ms = new MemoryStream();
            wb.SaveAs(ms);
            ms.Position = 0;

            var fileName = $"suppliers-{DateTime.UtcNow:yyyyMMdd-HHmm}-company-{_u.CompanyId ?? 0}.xlsx";
            const string contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            return File(ms.ToArray(), contentType, fileName);
        }

        // ====================== HAZARDS.xlsx ======================
        [HttpGet("hazards.xlsx")]
        public async Task<IActionResult> HazardsXlsx(
            [FromQuery] HazardFilterDto f,
            [FromQuery] int? devUserId = null,                                // vetëm që UI/Swagger ta tregojë
            [FromHeader(Name = "X-Dev-UserId")] int? devHeaderUserId = null)
        {
            // --- auth & role check (brenda metodës) ---
            if (_u.UserId is null)
                return Unauthorized(new { error = "Unauthorized", hint = "Use ?devUserId=<id> in Development." });

            // lejo Operator / Verifier / CompanyAdmin / Admin
            if (!(_u.Role == Role.Operator || _u.Role == Role.Verifier || _u.Role == Role.CompanyAdmin || _u.Role == Role.Admin))
                return Forbid();

            var q = _db.Hazards.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(f.Search))
                q = q.Where(h => h.Name.Contains(f.Search)
                              || h.Type.Contains(f.Search)
                              || (h.Description != null && h.Description.Contains(f.Search)));

            if (f.FromUtc.HasValue)
                q = q.Where(h => h.CreatedOn >= f.FromUtc.Value);

            if (f.ToUtc.HasValue)
                q = q.Where(h => h.CreatedOn < f.ToUtc.Value);

            var rows = await q
                .OrderBy(h => h.Name)
                .Select(h => new { h.Id, h.Name, h.Type, h.Severity, h.Likelihood, h.CreatedOn })
                .ToListAsync();

            using var wb = new XLWorkbook();
            var ws = wb.Worksheets.Add("Hazards");
            ws.Cell(1, 1).InsertTable(rows, "Hazards", true);
            ws.Columns().AdjustToContents();

            using var ms = new MemoryStream();
            wb.SaveAs(ms);
            ms.Position = 0;

            var fileName = $"hazards-{DateTime.UtcNow:yyyyMMdd-HHmm}-company-{_u.CompanyId ?? 0}.xlsx";
            const string contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            return File(ms.ToArray(), contentType, fileName);
        }

        // ====================== HAZARDS.pdf ======================
        [HttpGet("hazards.pdf")]
        public async Task<IActionResult> HazardsPdf(
            [FromQuery] HazardFilterDto f,
            [FromQuery] int? devUserId = null,
            [FromHeader(Name = "X-Dev-UserId")] int? devHeaderUserId = null)
        {
            // --- auth & role check (njësoj si te .xlsx) ---
            if (_u.UserId is null)
                return Unauthorized(new { error = "Unauthorized", hint = "Use ?devUserId=<id> in Development." });

            if (!(_u.Role == Role.Operator || _u.Role == Role.Verifier || _u.Role == Role.CompanyAdmin || _u.Role == Role.Admin))
                return Forbid();

            var q = _db.Hazards.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(f.Search))
                q = q.Where(h => h.Name.Contains(f.Search)
                              || h.Type.Contains(f.Search)
                              || (h.Description != null && h.Description.Contains(f.Search)));

            if (f.FromUtc.HasValue)
                q = q.Where(h => h.CreatedOn >= f.FromUtc.Value);

            if (f.ToUtc.HasValue)
                q = q.Where(h => h.CreatedOn < f.ToUtc.Value);

            var rows = await q
                .OrderBy(h => h.Name)
                .Select(h => new { h.Id, h.Name, h.Type, h.Severity, h.Likelihood, h.CreatedOn })
                .ToListAsync();

            QuestPDF.Settings.License = LicenseType.Community;
            var now = DateTime.UtcNow;

            var pdf = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Margin(36);

                    page.Header().Text("Hazards Export").SemiBold().FontSize(16);

                    page.Content().PaddingVertical(10).Column(col =>
                    {
                        col.Item().Text($"Generated: {now:yyyy-MM-dd HH:mm} UTC")
                            .FontSize(9).FontColor(Colors.Grey.Medium);

                        if (!string.IsNullOrWhiteSpace(f.Search))
                            col.Item().Text($"Filter: search='{f.Search}'")
                                .FontSize(9).FontColor(Colors.Grey.Medium);

                        if (f.FromUtc.HasValue || f.ToUtc.HasValue)
                            col.Item().Text($"Range: {f.FromUtc:yyyy-MM-dd} .. {f.ToUtc:yyyy-MM-dd}")
                                .FontSize(9).FontColor(Colors.Grey.Medium);

                        col.Item().Table(t =>
                        {
                            t.ColumnsDefinition(c =>
                            {
                                c.ConstantColumn(50);   // ID
                                c.RelativeColumn(2);    // Name
                                c.RelativeColumn(1.5f); // Type
                                c.ConstantColumn(70);   // Severity
                                c.ConstantColumn(85);   // Likelihood
                                c.ConstantColumn(95);   // CreatedOn
                            });

                            // header
                            t.Header(h =>
                            {
                                void HC(string s) => h.Cell().Padding(4)
                                    .Background(Colors.Grey.Lighten3).Text(s).SemiBold();
                                HC("ID"); HC("Name"); HC("Type"); HC("Severity"); HC("Likelihood"); HC("Created");
                            });

                            foreach (var r in rows)
                            {
                                t.Cell().Padding(4).Text(r.Id.ToString());
                                t.Cell().Padding(4).Text(r.Name ?? "");
                                t.Cell().Padding(4).Text(r.Type ?? "");
                                t.Cell().Padding(4).Text(r.Severity.ToString());
                                t.Cell().Padding(4).Text(r.Likelihood.ToString());
                                t.Cell().Padding(4).Text(r.CreatedOn.ToString("yyyy-MM-dd"));
                            }
                        });
                    });

                    page.Footer().AlignRight().Text(x =>
                    {
                        x.DefaultTextStyle(s => s.FontSize(9));
                        x.Span("Page ");
                        x.CurrentPageNumber();
                        x.Span(" / ");
                        x.TotalPages();
                    });
                });
            }).GeneratePdf();

            var fileName = $"hazards-{DateTime.UtcNow:yyyyMMdd-HHmm}-company-{_u.CompanyId ?? 0}.pdf";
            return File(pdf, "application/pdf", fileName);
        }

        // ===================== SUPPLIERS.pdf =====================
        [HttpGet("suppliers.pdf")]
        public async Task<IActionResult> SuppliersPdf(
            [FromQuery] SupplierFilterDto f,
            [FromQuery] int? devUserId = null,
            [FromHeader(Name = "X-Dev-UserId")] int? devHeaderUserId = null)
        {
            // --- auth & role check (njësoj si te .xlsx) ---
            if (_u.UserId is null)
                return Unauthorized(new { error = "Unauthorized", hint = "Use ?devUserId=<id> in Development." });

            // vetëm Verifier / CompanyAdmin / Admin (si te .xlsx)
            if (!(_u.Role == Role.Verifier || _u.Role == Role.CompanyAdmin || _u.Role == Role.Admin))
                return Forbid();

            var q = _db.Suppliers.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(f.Search))
                q = q.Where(s => s.Name.Contains(f.Search));

            if (f.Status.HasValue)
                q = q.Where(s => s.ApprovalStatus == f.Status.Value);

            if (f.FromUtc.HasValue)
                q = q.Where(s => s.CreatedOnUtc >= f.FromUtc.Value);

            if (f.ToUtc.HasValue)
                q = q.Where(s => s.CreatedOnUtc < f.ToUtc.Value);

            var rows = await q
                .OrderBy(s => s.Name)
                .Select(s => new { s.Id, s.Name, s.ApprovalStatus, s.CreatedOnUtc })
                .ToListAsync();

            QuestPDF.Settings.License = LicenseType.Community;
            var now = DateTime.UtcNow;

            var pdf = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Margin(36);

                    page.Header().Text("Suppliers Export").SemiBold().FontSize(16);

                    page.Content().PaddingVertical(10).Column(col =>
                    {
                        col.Item().Text($"Generated: {now:yyyy-MM-dd HH:mm} UTC")
                            .FontSize(9).FontColor(Colors.Grey.Medium);

                        if (!string.IsNullOrWhiteSpace(f.Search))
                            col.Item().Text($"Filter: search='{f.Search}'")
                                .FontSize(9).FontColor(Colors.Grey.Medium);

                        if (f.Status.HasValue)
                            col.Item().Text($"Filter: status={f.Status}")
                                .FontSize(9).FontColor(Colors.Grey.Medium);

                        if (f.FromUtc.HasValue || f.ToUtc.HasValue)
                            col.Item().Text($"Range: {f.FromUtc:yyyy-MM-dd} .. {f.ToUtc:yyyy-MM-dd}")
                                .FontSize(9).FontColor(Colors.Grey.Medium);

                        col.Item().Table(t =>
                        {
                            t.ColumnsDefinition(c =>
                            {
                                c.ConstantColumn(50);   // ID
                                c.RelativeColumn(2);    // Name
                                c.ConstantColumn(120);  // ApprovalStatus
                                c.ConstantColumn(110);  // CreatedOnUtc
                            });

                            // header
                            t.Header(h =>
                            {
                                void HC(string s) => h.Cell().Padding(4)
                                    .Background(Colors.Grey.Lighten3).Text(s).SemiBold();
                                HC("ID"); HC("Name"); HC("ApprovalStatus"); HC("Created");
                            });

                            foreach (var r in rows)
                            {
                                t.Cell().Padding(4).Text(r.Id.ToString());
                                t.Cell().Padding(4).Text(r.Name ?? "");
                                t.Cell().Padding(4).Text(r.ApprovalStatus.ToString());
                                t.Cell().Padding(4).Text(r.CreatedOnUtc.ToString("yyyy-MM-dd"));
                            }
                        });
                    });

                    page.Footer().AlignRight().Text(x =>
                    {
                        x.DefaultTextStyle(s => s.FontSize(9));
                        x.Span("Page ");
                        x.CurrentPageNumber();
                        x.Span(" / ");
                        x.TotalPages();
                    });
                });
            }).GeneratePdf();

            var fileName = $"suppliers-{DateTime.UtcNow:yyyyMMdd-HHmm}-company-{_u.CompanyId ?? 0}.pdf";
            return File(pdf, "application/pdf", fileName);
        }

        // ====================== INVENTORY.xlsx ======================
        [HttpGet("inventory.xlsx")]
        public async Task<IActionResult> InventoryXlsx(
            [FromQuery] InventoryFilterDto f,
            [FromQuery] int? devUserId = null,
            [FromHeader(Name = "X-Dev-UserId")] int? devHeaderUserId = null)
        {
            if (_u.UserId is null)
                return Unauthorized(new { error = "Unauthorized", hint = "Use ?devUserId=<id> in Development." });

            if (!(_u.Role == Role.Operator || _u.Role == Role.Verifier || _u.Role == Role.CompanyAdmin || _u.Role == Role.Admin))
                return Forbid();

            // --- AUTO-DETECT property names on InventoryItem ---
            var invEntity = _db.Model.GetEntityTypes().FirstOrDefault(t => t.ClrType.Name == "InventoryItem");
            if (invEntity is null)
                return Problem("Entity 'InventoryItem' not found in EF model.");

            string? Pick(params string[] names) => names.FirstOrDefault(n => invEntity.FindProperty(n) != null);

            // required-ish
            var idProp = Pick("Id") ?? "Id";
            var nameProp = Pick("Name", "ItemName", "ProductName");
            var createdProp = Pick("CreatedOnUtc", "CreatedOn", "Created");
            var updatedProp = Pick("UpdatedOnUtc", "UpdatedOn", "Updated");

            if (nameProp is null)
                return Problem("Could not detect a name field on InventoryItem (tried: Name, ItemName, ProductName).");

            // optional
            var batchProp = Pick("BatchNumber", "LotCode", "BatchCode");
            var qtyProp = Pick("Quantity", "Qty");
            var unitProp = Pick("Unit", "UnitOfMeasure", "Uom");
            var locProp = Pick("Location", "StorageLocation");
            var expProp = Pick("ExpirationDateUtc", "ExpiresOnUtc", "ExpirationDate", "ExpiryDate");

            var q = _db.InventoryItems.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(f.Search))
            {
                var s = f.Search;
                q = q.Where(i =>
                    EF.Property<string>(i, nameProp).Contains(s) ||
                    (batchProp != null && EF.Property<string?>(i, batchProp)!.Contains(s)) ||
                    (locProp != null && EF.Property<string?>(i, locProp)!.Contains(s)));
            }

            if (!string.IsNullOrWhiteSpace(f.Location) && locProp != null)
                q = q.Where(i => EF.Property<string?>(i, locProp)!.Contains(f.Location!));

            if (f.FromUtc.HasValue)
                q = q.Where(i => (EF.Property<DateTime?>(i, updatedProp ?? createdProp!)
                                  ?? EF.Property<DateTime?>(i, createdProp!)) >= f.FromUtc.Value);

            if (f.ToUtc.HasValue)
                q = q.Where(i => (EF.Property<DateTime?>(i, updatedProp ?? createdProp!)
                                  ?? EF.Property<DateTime?>(i, createdProp!)) < f.ToUtc.Value);

            var rows = await q
                .OrderBy(i => EF.Property<string>(i, nameProp))
                .Select(i => new
                {
                    Id = EF.Property<int>(i, idProp),
                    Name = EF.Property<string>(i, nameProp),
                    Batch = batchProp != null ? EF.Property<string?>(i, batchProp) : null,
                    Quantity = qtyProp != null ? EF.Property<decimal?>(i, qtyProp) : null,
                    Unit = unitProp != null ? EF.Property<string?>(i, unitProp) : null,
                    Location = locProp != null ? EF.Property<string?>(i, locProp) : null,
                    Updated = (updatedProp != null ? EF.Property<DateTime?>(i, updatedProp) : null)
                                 ?? (createdProp != null ? EF.Property<DateTime?>(i, createdProp) : null),
                    Expiration = expProp != null ? EF.Property<DateTime?>(i, expProp) : null
                })
                .ToListAsync();

            using var wb = new XLWorkbook();
            var ws = wb.Worksheets.Add("Inventory");
            ws.Cell(1, 1).InsertTable(rows, "Inventory", true);
            ws.Columns().AdjustToContents();

            using var ms = new MemoryStream();
            wb.SaveAs(ms); ms.Position = 0;

            var fileName = $"inventory-{DateTime.UtcNow:yyyyMMdd-HHmm}-company-{_u.CompanyId ?? 0}.xlsx";
            const string contentType = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
            return File(ms.ToArray(), contentType, fileName);
        }

        // ====================== INVENTORY.pdf ======================
        [HttpGet("inventory.pdf")]
        public async Task<IActionResult> InventoryPdf(
            [FromQuery] InventoryFilterDto f,
            [FromQuery] int? devUserId = null,
            [FromHeader(Name = "X-Dev-UserId")] int? devHeaderUserId = null)
        {
            if (_u.UserId is null)
                return Unauthorized(new { error = "Unauthorized", hint = "Use ?devUserId=<id> in Development." });

            if (!(_u.Role == Role.Operator || _u.Role == Role.Verifier || _u.Role == Role.CompanyAdmin || _u.Role == Role.Admin))
                return Forbid();

            var invEntity = _db.Model.GetEntityTypes().FirstOrDefault(t => t.ClrType.Name == "InventoryItem");
            if (invEntity is null)
                return Problem("Entity 'InventoryItem' not found in EF model.");

            string? Pick(params string[] names) => names.FirstOrDefault(n => invEntity.FindProperty(n) != null);

            var idProp = Pick("Id") ?? "Id";
            var nameProp = Pick("Name", "ItemName", "ProductName");
            var createdProp = Pick("CreatedOnUtc", "CreatedOn", "Created");
            var updatedProp = Pick("UpdatedOnUtc", "UpdatedOn", "Updated");
            if (nameProp is null)
                return Problem("Could not detect a name field on InventoryItem (tried: Name, ItemName, ProductName).");

            var batchProp = Pick("BatchNumber", "LotCode", "BatchCode");
            var qtyProp = Pick("Quantity", "Qty");
            var unitProp = Pick("Unit", "UnitOfMeasure", "Uom");
            var locProp = Pick("Location", "StorageLocation");
            var expProp = Pick("ExpirationDateUtc", "ExpiresOnUtc", "ExpirationDate", "ExpiryDate");

            var q = _db.InventoryItems.AsNoTracking();

            if (!string.IsNullOrWhiteSpace(f.Search))
            {
                var s = f.Search;
                q = q.Where(i =>
                    EF.Property<string>(i, nameProp).Contains(s) ||
                    (batchProp != null && EF.Property<string?>(i, batchProp)!.Contains(s)) ||
                    (locProp != null && EF.Property<string?>(i, locProp)!.Contains(s)));
            }

            if (!string.IsNullOrWhiteSpace(f.Location) && locProp != null)
                q = q.Where(i => EF.Property<string?>(i, locProp)!.Contains(f.Location!));

            if (f.FromUtc.HasValue)
                q = q.Where(i => (EF.Property<DateTime?>(i, updatedProp ?? createdProp!)
                                  ?? EF.Property<DateTime?>(i, createdProp!)) >= f.FromUtc.Value);

            if (f.ToUtc.HasValue)
                q = q.Where(i => (EF.Property<DateTime?>(i, updatedProp ?? createdProp!)
                                  ?? EF.Property<DateTime?>(i, createdProp!)) < f.ToUtc.Value);

            var rows = await q
                .OrderBy(i => EF.Property<string>(i, nameProp))
                .Select(i => new
                {
                    Id = EF.Property<int>(i, idProp),
                    Name = EF.Property<string>(i, nameProp),
                    Batch = batchProp != null ? EF.Property<string?>(i, batchProp) : null,
                    Quantity = qtyProp != null ? EF.Property<decimal?>(i, qtyProp) : null,
                    Unit = unitProp != null ? EF.Property<string?>(i, unitProp) : null,
                    Location = locProp != null ? EF.Property<string?>(i, locProp) : null,
                    Updated = (updatedProp != null ? EF.Property<DateTime?>(i, updatedProp) : null)
                                 ?? (createdProp != null ? EF.Property<DateTime?>(i, createdProp) : null),
                    Expiration = expProp != null ? EF.Property<DateTime?>(i, expProp) : null
                })
                .ToListAsync();
            string F(DateTime? d) => (d.HasValue && d.Value.Year > 1900) ? d.Value.ToString("yyyy-MM-dd"):"—";


            QuestPDF.Settings.License = LicenseType.Community;
            var now = DateTime.UtcNow;

            var pdf = Document.Create(container =>
            {
                container.Page(page =>
                {
                    page.Margin(36);
                    page.Size(PageSizes.A4.Landscape());

                    page.Header().Text("Inventory Export").SemiBold().FontSize(16);

                    page.Content().PaddingVertical(10).Column(col =>
                    {
                        col.Item().Text($"Generated: {now:yyyy-MM-dd HH:mm} UTC")
                            .FontSize(9).FontColor(Colors.Grey.Medium);

                        if (!string.IsNullOrWhiteSpace(f.Search))
                            col.Item().Text($"Filter: search='{f.Search}'").FontSize(9).FontColor(Colors.Grey.Medium);

                        if (!string.IsNullOrWhiteSpace(f.Location))
                            col.Item().Text($"Filter: location='{f.Location}'").FontSize(9).FontColor(Colors.Grey.Medium);

                        if (f.FromUtc.HasValue || f.ToUtc.HasValue)
                            col.Item().Text($"Range: {f.FromUtc:yyyy-MM-dd} .. {f.ToUtc:yyyy-MM-dd}")
                                .FontSize(9).FontColor(Colors.Grey.Medium);

                        col.Item().Table(t =>
                        {
                            t.ColumnsDefinition(c =>
                            {
                                c.ConstantColumn(50);    // ID
                                c.RelativeColumn(2);     // Name
                                c.RelativeColumn(1.2f);  // Batch/Lot (ish SKU)
                                c.ConstantColumn(80);    // Quantity
                                c.ConstantColumn(70);    // Unit
                                c.RelativeColumn(1.2f);  // Location
                                c.ConstantColumn(110);   // Updated
                                c.ConstantColumn(110);   // Expiration
                            });

                            // header
                            t.Header(h =>
                            {
                                void HC(string s) => h.Cell().Padding(4)
                                    .Background(Colors.Grey.Lighten3).Text(s).SemiBold();
                                HC("ID"); HC("Name"); HC("Batch/Lot"); HC("Qty"); HC("Unit"); HC("Location"); HC("Updated"); HC("Expiration");
                            });

                            int i = 0;
                            foreach (var r in rows)
                            {
                                var bg = (i++ % 2 == 0) ? Colors.White : Colors.Grey.Lighten5;

                                t.Cell().Background(bg).Padding(4).Text(r.Id.ToString());
                                t.Cell().Background(bg).Padding(4).Text(r.Name ?? "");
                                t.Cell().Background(bg).Padding(4).Text(r.Batch ?? "");
                                t.Cell().Background(bg).Padding(4).AlignRight().Text((r.Quantity ?? 0).ToString("0.##"));
                                t.Cell().Background(bg).Padding(4).Text(r.Unit ?? "");
                                t.Cell().Background(bg).Padding(4).Text(r.Location ?? "");
                                t.Cell().Background(bg).Padding(4).Text(F(r.Updated));
                                t.Cell().Background(bg).Padding(4).Text(F(r.Expiration));
                            }

                        });
                    });

                    page.Footer().AlignRight().Text(x =>
                    {
                        x.DefaultTextStyle(s => s.FontSize(9));
                        x.Span("Page "); x.CurrentPageNumber(); x.Span(" / "); x.TotalPages();
                    });
                });
            }).GeneratePdf();

            var fileName = $"inventory-{DateTime.UtcNow:yyyyMMdd-HHmm}-company-{_u.CompanyId ?? 0}.pdf";
            return File(pdf, "application/pdf", fileName);
        }

    }
}
