using HaccpSuite.Core.DTOs;

namespace HaccpSuite.Core.Interfaces
{
    public interface ICcpService
    {
        Task<IEnumerable<CcpDto>> GetAllCcpsAsync();
        Task<CcpDto?> GetCcpByIdAsync(int id);
        Task<CcpDto> CreateCcpAsync(CcpDto dto);
        Task<CcpDto?> UpdateCcpAsync(int id, CcpDto dto);
        Task<bool> DeleteCcpAsync(int id);
        Task<IEnumerable<CcpDto>> GetCcpsByCompanyAsync(int companyId);
    }
}
