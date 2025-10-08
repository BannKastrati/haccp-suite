using HaccpSuite.Core.DTOs;

namespace HaccpSuite.Core.Interfaces
{
    public interface ICompanyService
    {
        Task<IEnumerable<CompanyDto>> GetAllCompaniesAsync();
        Task<CompanyDto?> GetCompanyByIdAsync(int id);
        Task<IEnumerable<CompanyTypeDto>> GetCompanyTypesAsync();
        Task<CompanyDto> CreateCompanyAsync(CompanyDto dto);
        Task<CompanyDto?> UpdateCompanyAsync(int id, CompanyDto dto);
        Task<bool> DeleteCompanyAsync(int id);
        Task<PagedResult<CompanyListItemDto>> SearchAsync(CompanyQueryDto query);
    }
}
