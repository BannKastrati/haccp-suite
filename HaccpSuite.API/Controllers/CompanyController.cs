using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Interfaces;
using Microsoft.AspNetCore.Mvc;
using HaccpSuite.API.Filters;
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Auth;
using Microsoft.AspNetCore.Authorization;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/companies")] 
    [DevImpersonate]
    [Authorize]
    public class CompanyController : ControllerBase
    {
        private readonly ICompanyService _companyService;
        private readonly IUserContext _user;

        public CompanyController(ICompanyService companyService, IUserContext user)
        {
            _companyService = companyService;
            _user = user;
        }

        private bool IsGlobal => _user.Role is Role.Admin or Role.Verifier;

        // GET: api/companies
        [HttpGet]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> GetCompanies([FromQuery] int? devUserId = null)
        {
            if (IsGlobal)
            {
                var companies = await _companyService.GetAllCompaniesAsync();
                return Ok(companies);
            }

            // Jo-globalët (Operator/CompanyAdmin): vetëm kompania e tyre
            if (_user.CompanyId is null) return Forbid();

            var mine = await _companyService.GetCompanyByIdAsync(_user.CompanyId.Value);
            return Ok(mine is null ? Array.Empty<CompanyDto>() : new[] { mine });
        }

        // GET: api/companies/types
        [HttpGet("types")]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> GetCompanyTypes([FromQuery] int? devUserId = null)
        {
            var companyTypes = await _companyService.GetCompanyTypesAsync();
            return Ok(companyTypes);
        }

        // GET: api/companies/{id}
        [HttpGet("{id:int}")]
        [RequireRole(Role.Operator, Role.CompanyAdmin, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> GetCompanyById(int id, [FromQuery] int? devUserId = null)
        {
            var company = await _companyService.GetCompanyByIdAsync(id);
            if (company == null) return NotFound();

            // Jo-globalët s’shohin kompani të tjera
            if (!IsGlobal && (_user.CompanyId is null || company.Id != _user.CompanyId))
                return Forbid();

            return Ok(company);
        }

        // POST: api/companies
        [HttpPost]
        [RequireRole(Role.Admin)]
        public async Task<IActionResult> CreateCompany([FromBody] CompanyDto companyDto, [FromQuery] int? devUserId = null)
        {
            if (!ModelState.IsValid) return ValidationProblem(ModelState);

            var createdCompany = await _companyService.CreateCompanyAsync(companyDto);
            return CreatedAtAction(nameof(GetCompanyById), new { id = createdCompany.Id }, createdCompany);
        }

        // PUT: api/companies/{id}
        [HttpPut("{id:int}")]
        [RequireRole(Role.Admin, Role.CompanyAdmin)]
        public async Task<IActionResult> UpdateCompany(int id, [FromBody] CompanyDto companyDto, [FromQuery] int? devUserId = null)
        {
            if (!ModelState.IsValid) return ValidationProblem(ModelState);

            // CompanyAdmin mund të editojë vetëm kompaninë e vet
            if (_user.Role == Role.CompanyAdmin)
            {
                if (_user.CompanyId is null || _user.CompanyId != id) return Forbid();
            }

            var updatedCompany = await _companyService.UpdateCompanyAsync(id, companyDto);
            if (updatedCompany == null) return NotFound();

            return Ok(updatedCompany);
        }

        // DELETE: api/companies/{id}
        [HttpDelete("{id:int}")]
        [RequireRole(Role.Admin)]
        public async Task<IActionResult> DeleteCompany(int id, [FromQuery] int? devUserId = null)
        {
            var result = await _companyService.DeleteCompanyAsync(id);
            if (!result) return NotFound();
            return NoContent();
        }

        // GET: api/companies/paged
        [HttpGet("paged")]
        [RequireRole(Role.Verifier, Role.Admin)] // rekomandoj ta lini vetëm për global
        public async Task<ActionResult<PagedResult<CompanyListItemDto>>> GetCompaniesPaged(
            [FromQuery] CompanyQueryDto query, [FromQuery] int? devUserId = null)
        {
            var result = await _companyService.SearchAsync(query);
            return Ok(result);
        }
    }
}
