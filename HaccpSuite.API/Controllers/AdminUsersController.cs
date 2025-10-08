using HaccpSuite.Core.DTOs.Users;
using HaccpSuite.Core.Interfaces;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/admin/users")]
    [Authorize(Roles = "Admin")]
    public class AdminUsersController : ControllerBase
    {
        private readonly IUserAdminService _svc;

        public AdminUsersController(IUserAdminService svc) => _svc = svc;

        [HttpPost]
        public async Task<IActionResult> Create([FromBody] CreateUserDto dto)
        {
            var (user, temp) = await _svc.CreateAsync(dto);
            return CreatedAtAction(nameof(GetById), new { id = user.Id }, new { user, tempPassword = temp });
        }

        [HttpGet]
        public async Task<IActionResult> List([FromQuery] string? role = null, [FromQuery] int? companyId = null)
            => Ok(await _svc.ListAsync(role, companyId));

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetById(int id)
        {
            var u = await _svc.GetByIdAsync(id);
            return u is null ? NotFound() : Ok(u);
        }
    }
}
