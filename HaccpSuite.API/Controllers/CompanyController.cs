using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Interfaces;
using Microsoft.AspNetCore.Mvc;
using HaccpSuite.API.Filters; 
using HaccpSuite.Core.Enums;

namespace HaccpSuite.API.Controllers
{
    [ApiController]
    [Route("api/companies")]
    [DevImpersonate]
    public class CompanyController : ControllerBase
    {
        private readonly ICompanyService _companyService;

        public CompanyController(ICompanyService companyService)
        {
            _companyService = companyService;
        }

        // GET: api/company
        [HttpGet]
        [RequireRole(Role.Verifier, Role.Admin)]
        public async Task<IActionResult> GetCompanies([FromQuery] int? devUserId = null)
        {
            var companies = await _companyService.GetAllCompaniesAsync();
            return Ok(companies);
        }

        // GET: api/company/types
        [HttpGet("types")]
        [RequireRole(Role.Operator, Role.Verifier, Role.Admin)]
        public async Task<IActionResult> GetCompanyTypes([FromQuery] int? devUserId = null)
        {
            var companyTypes = await _companyService.GetCompanyTypesAsync();
            return Ok(companyTypes);
        }

        // GET: api/company/5
        [HttpGet("{id}")]
        [RequireRole(Role.Verifier, Role.Admin)]
        public async Task<IActionResult> GetCompanyById(int id, [FromQuery] int? devUserId = null)
        {
            var company = await _companyService.GetCompanyByIdAsync(id);
            if (company == null)
                return NotFound();

            return Ok(company);
        }

        // POST: api/company
        [HttpPost]
        [RequireRole(Role.Admin)]
        public async Task<IActionResult> CreateCompany([FromBody] CompanyDto companyDto, [FromQuery] int? devUserId = null)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var createdCompany = await _companyService.CreateCompanyAsync(companyDto);
            return Ok(createdCompany);
        }

        // PUT: api/company/5
        [HttpPut("{id}")]
        [RequireRole(Role.Admin)]
        public async Task<IActionResult> UpdateCompany(int id, [FromBody] CompanyDto companyDto, [FromQuery] int? devUserId = null)
        {
            if (!ModelState.IsValid)
                return BadRequest(ModelState);

            var updatedCompany = await _companyService.UpdateCompanyAsync(id, companyDto);
            if (updatedCompany == null)
                return NotFound();

            return Ok(updatedCompany);
        }

        // DELETE: api/company/5
        [HttpDelete("{id}")]
        [RequireRole(Role.Admin)]
        public async Task<IActionResult> DeleteCompany(int id, [FromQuery] int? devUserId = null)
        {
            var result = await _companyService.DeleteCompanyAsync(id);
            if (!result)
                return NotFound();

            return NoContent();
        }

        [HttpGet("paged")]
        [RequireRole(Role.Verifier, Role.Admin)]
        public async Task<ActionResult<PagedResult<CompanyListItemDto>>> GetCompaniesPaged(
        [FromQuery] CompanyQueryDto query, [FromQuery] int? devUserId = null)
        {
            var result = await _companyService.SearchAsync(query);
            return Ok(result);
        }

    }
}
