using HaccpSuite.Core.Auth;
using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/[controller]")]
public class NotificationsController : ControllerBase
{
    private readonly INotificationService _svc;
    private readonly IUserContext _user;

    public NotificationsController(INotificationService notifications, IUserContext user)
    {
        _svc = notifications;
        _user = user;
    }

    // 👉 Resolver që merr parasysh parametrat e veprimit
    private int GetUserIdOrThrow(
        int? userIdParam = null,
        int? devUserIdParam = null)
    {
        if (userIdParam is int u1 && u1 > 0) return u1;
        if (devUserIdParam is int u2 && u2 > 0) return u2;

        // Header-i custom (fallback)
        var raw = HttpContext.Request.Headers["X-Dev-UserId"].FirstOrDefault()
                  ?? HttpContext.Request.Query["devUserId"].FirstOrDefault();
        if (int.TryParse(raw, out var devId)) return devId;

        // Claims (nëse je loguar realisht)
        var claim = User?.Claims?.FirstOrDefault(c =>
            c.Type == "sub" || c.Type.EndsWith("/nameidentifier") || c.Type == "userId");
        if (claim != null && int.TryParse(claim.Value, out var idFromClaim))
            return idFromClaim;

        throw new InvalidOperationException("UserId not resolved. Provide userId or devUserId.");
    }

    [HttpGet("mine")]
    public async Task<IActionResult> GetMine(
        [FromQuery] bool unreadOnly = false,
        // 👇 këta dy do të shfaqen në Swagger si parametra
        [FromQuery] int? userId = null,
        [FromQuery] int? devUserId = null)
    {
        var userIdResolved = GetUserIdOrThrow(userId, devUserId);
        var list = await _svc.GetMineAsync(userIdResolved, unreadOnly);
        return Ok(list);
    }

    [HttpGet("unread-count")]
    public async Task<IActionResult> GetUnreadCount(
        [FromQuery] int? userId = null,
        [FromQuery] int? devUserId = null)
    {
        var userIdResolved = GetUserIdOrThrow(userId, devUserId);
        var count = await _svc.GetUnreadCountAsync(userIdResolved);
        return Ok(new { count });
    }

    [HttpPost]
    public async Task<IActionResult> Create([FromBody] CreateNotificationRequest req,
        [FromQuery] int? userId = null,
        [FromQuery] int? devUserId = null)
    {
        if (req.UserId <= 0)
            req.UserId = GetUserIdOrThrow(userId, devUserId);

        var n = await _svc.CreateAsync(req);
        return Ok(n);
    }

    [HttpPost("{id}/read")]
    public async Task<IActionResult> MarkAsRead(
        [FromRoute] int id,
        [FromQuery] int? userId = null,
        [FromQuery] int? devUserId = null)
    {
        var userIdResolved = GetUserIdOrThrow(userId, devUserId);
        var ok = await _svc.MarkAsReadAsync(id, userIdResolved);
        if (!ok) return NotFound();
        return NoContent();
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead([FromQuery] int? userId = null)
    {
        var uid = userId ?? _user.UserId;
        if (uid is null) return BadRequest("UserId is required.");
        await _svc.MarkAllReadAsync(uid.Value);
        return NoContent();
    }
}
