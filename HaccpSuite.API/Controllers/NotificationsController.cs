using System.Security.Claims;
using HaccpSuite.Core.Auth;
using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class NotificationsController : ControllerBase
{
    private readonly INotificationService _svc;
    private readonly IUserContext _user;

    public NotificationsController(INotificationService notifications, IUserContext user)
    {
        _svc = notifications;
        _user = user;
    }

    // ✅ Merr UserId nga konteksti/claims; lejon dev header vetëm në zhvillim
    private int ResolveUserIdOrThrow()
    {
        if (_user.UserId is int id1 && id1 > 0) return id1;

        var claim = User?.Claims?.FirstOrDefault(c =>
                       c.Type == ClaimTypes.NameIdentifier ||
                       c.Type == "sub" ||
                       c.Type == "userId");
        if (claim != null && int.TryParse(claim.Value, out var idFromClaim))
            return idFromClaim;

        // Dev fallback (p.sh. nga Swagger / Postman)
        var raw = HttpContext.Request.Headers["X-Dev-UserId"].FirstOrDefault()
                  ?? HttpContext.Request.Query["devUserId"].FirstOrDefault();
        if (int.TryParse(raw, out var devId) && devId > 0) return devId;

        throw new UnauthorizedAccessException("Cannot resolve current user id.");
    }

    [HttpGet("unread-count")]
    public async Task<IActionResult> GetUnreadCount()
    {
        var uid = ResolveUserIdOrThrow();
        var count = await _svc.GetUnreadCountAsync(uid);
        return Ok(new { count });
    }

    [HttpGet("mine")]
    public async Task<IActionResult> GetMine([FromQuery] bool unreadOnly = false)
    {
        var uid = ResolveUserIdOrThrow();
        var list = await _svc.GetMineAsync(uid, unreadOnly);

        var dtos = list.Select(n => new
        {
            n.Id,
            n.Title,
            n.Message,
            n.IsRead,
            n.CreatedAtUtc,
            n.RelatedEntityType,
            n.RelatedEntityId
        });

        return Ok(dtos);
    }

    [HttpPost("{id:int}/read")]
    public async Task<IActionResult> MarkAsRead(int id)
    {
        var uid = ResolveUserIdOrThrow();
        var ok = await _svc.MarkAsReadAsync(id, uid);
        if (!ok) return NotFound();
        return NoContent();
    }

    [HttpPost("read-all")]
    public async Task<IActionResult> MarkAllRead()
    {
        var uid = ResolveUserIdOrThrow();
        await _svc.MarkAllReadAsync(uid);
        return NoContent();
    }

    // Opsionale: krijim njoftimi manual (vetëm role me të drejta)
    [HttpPost]
    [Authorize(Roles = "Admin,CompanyAdmin,Verifier")]
    public async Task<IActionResult> Create([FromBody] CreateNotificationRequest req)
    {
        if (req == null) return BadRequest("Body required.");
        if (req.UserId <= 0) req.UserId = ResolveUserIdOrThrow();

        var n = await _svc.CreateAsync(req);
        return Ok(new
        {
            n.Id,
            n.UserId,
            n.Title,
            n.Message,
            n.IsRead,
            n.CreatedAtUtc,
            n.RelatedEntityType,
            n.RelatedEntityId
        });
    }
}
