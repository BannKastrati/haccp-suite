using HaccpSuite.Infrastructure.Data;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using static HaccpSuite.Core.DTOs.DashboardDtos;
using System.Globalization;
using HaccpSuite.Core.DTOs;
using Microsoft.AspNetCore.Authorization;

namespace HaccpSuite.API.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class DashboardController : ControllerBase
{
    private readonly ApplicationDbContext _context;
    public DashboardController(ApplicationDbContext context) => _context = context;

    private static (DateTime startUtc, DateTime endUtc) Range(string range)
    {
        var now = DateTime.UtcNow;
        return range?.ToLowerInvariant() switch
        {
            "last_30" => (now.AddDays(-30), now),
            "ytd" => (new DateTime(now.Year, 1, 1, 0, 0, 0, DateTimeKind.Utc), now),
            _ => (now.AddDays(-90), now), // default last_90
        };
    }

    // GET api/dashboard/trend?range=last_90|last_30|ytd
    [HttpGet("trend")]
    public async Task<ActionResult<IEnumerable<MonthlyPointDto>>> GetTrend([FromQuery] string range = "last_90")
    {
        var (startUtc, endUtc) = Range(range);

        // Group hazards & ccps by Year/Month within range
        var haz = await _context.Hazards
            .Where(h => h.CreatedOn >= startUtc && h.CreatedOn <= endUtc)
            .GroupBy(h => new { h.CreatedOn.Year, h.CreatedOn.Month })
            .Select(g => new { g.Key.Year, g.Key.Month, Count = g.Count() })
            .ToListAsync();

        var ccp = await _context.Ccps
            .Where(c => c.CreatedOn >= startUtc && c.CreatedOn <= endUtc)
            .GroupBy(c => new { c.CreatedOn.Year, c.CreatedOn.Month })
            .Select(g => new { g.Key.Year, g.Key.Month, Count = g.Count() })
            .ToListAsync();

        // Build month bins from start..end (inclusive)
        var points = new List<MonthlyPointDto>();
        var cursor = new DateTime(startUtc.Year, startUtc.Month, 1, 0, 0, 0, DateTimeKind.Utc);
        var limit = new DateTime(endUtc.Year, endUtc.Month, 1, 0, 0, 0, DateTimeKind.Utc);

        while (cursor <= limit)
        {
            var y = cursor.Year;
            var m = cursor.Month;

            var hazCount = haz.FirstOrDefault(x => x.Year == y && x.Month == m)?.Count ?? 0;
            var ccpCount = ccp.FirstOrDefault(x => x.Year == y && x.Month == m)?.Count ?? 0;

            points.Add(new MonthlyPointDto
            {
                Key = $"{y:D4}-{m:D2}",
                Label = CultureInfo.CurrentCulture.DateTimeFormat.AbbreviatedMonthNames[m - 1], // "Jan"
                Hazards = hazCount,
                Ccps = ccpCount
            });

            cursor = cursor.AddMonths(1);
        }

        return Ok(points);
    }

    // GET api/dashboard/severity?range=last_90|last_30|ytd
    [HttpGet("severity")]
    public async Task<ActionResult<IEnumerable<NameValueDto>>> GetSeverity([FromQuery] string range = "last_90")
    {
        var (startUtc, endUtc) = Range(range);

        // Map integer Severity (1–5) into named buckets.
        // Thresholds (easy to tweak):
        // 1–2 => Low, 3 => Medium, 4 => High, 5+ => Critical
        var data = await _context.Hazards
            .AsNoTracking()
            .Where(h => h.CreatedOn >= startUtc && h.CreatedOn < endUtc)
            .Select(h => new
            {
                Bucket =
                    h.Severity <= 2 ? "Low" :
                    h.Severity == 3 ? "Medium" :
                    h.Severity == 4 ? "High" :
                    "Critical"
            }) // written inline so EF can translate it to SQL
            .GroupBy(x => x.Bucket)
            .Select(g => new { Name = g.Key, Count = g.Count() })
            .ToListAsync();

        // Normalize order + include zeros for missing buckets
        var order = new[] { "Low", "Medium", "High", "Critical" };
        var map = data.ToDictionary(x => x.Name, x => x.Count);

        var result = order.Select(n => new NameValueDto
        {
            Name = n,
            Value = map.GetValueOrDefault(n, 0)
        }).ToList();

        return Ok(result);
    }

    [HttpGet("recent")]
    public async Task<ActionResult<IEnumerable<RecentItemDto>>> GetRecent(
        [FromQuery] string range = "last_90",
        [FromQuery] int limit = 10)
    {
        var (startUtc, endUtc) = Range(range);
        limit = Math.Clamp(limit, 1, 100);

        // Hazards
        var hazards = await _context.Hazards
            .AsNoTracking()
            .Where(h => h.CreatedOn >= startUtc && h.CreatedOn < endUtc)
            .OrderByDescending(h => h.CreatedOn)
            .Select(h => new RecentItemDto
            {
                Type = "Hazard",
                Id = h.Id,
                Title = h.Name,
                When = h.CreatedOn,
                By = null
            })
            .Take(limit)
            .ToListAsync();

        // CCPs (title uses the id to avoid assuming a Name property)
        var ccps = await _context.Ccps
            .AsNoTracking()
            .Where(c => c.CreatedOn >= startUtc && c.CreatedOn < endUtc)
            .OrderByDescending(c => c.CreatedOn)
            .Select(c => new RecentItemDto
            {
                Type = "CCP",
                Id = c.Id,
                Title = "CCP #" + c.Id,
                When = c.CreatedOn,
                By = null
            })
            .Take(limit)
            .ToListAsync();

        // If your Company entity has CreatedOn, you can include it too.
        // Uncomment this block ONLY if Company.CreatedOn exists.
        /*
        var companies = await _context.Companies
            .AsNoTracking()
            .Where(co => co.CreatedOn >= startUtc && co.CreatedOn < endUtc)
            .OrderByDescending(co => co.CreatedOn)
            .Select(co => new RecentItemDto
            {
                Type = "Company",
                Id = co.Id,
                Title = co.Name,
                When = co.CreatedOn,
                By = null
            })
            .Take(limit)
            .ToListAsync();
        */

        // Merge & sort (server already sorted; we re-sort after merging)
        var merged = hazards
            .Concat(ccps)
            // .Concat(companies) // add if you enabled the block above
            .OrderByDescending(x => x.When)
            .Take(limit)
            .ToList();

        return Ok(merged);
    }


    // GET: /api/dashboard/summary
    [HttpGet("summary")]
    public async Task<IActionResult> Summary()
    {
        var hazards = await _context.Hazards.CountAsync();
        var ccps = await _context.Ccps.CountAsync();
        var companies = await _context.Companies.CountAsync();
        var openTasks = 0; // TODO: update when you have a Tasks table

        return Ok(new { hazards, ccps, companies, openTasks });
    }
}
