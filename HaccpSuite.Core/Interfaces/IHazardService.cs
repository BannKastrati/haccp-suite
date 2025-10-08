using HaccpSuite.Core.DTOs;

namespace HaccpSuite.Core.Interfaces
{
    public interface IHazardService
    {
        Task<IEnumerable<HazardDto>> GetAllHazardsAsync();
        Task<HazardDto?> GetHazardByIdAsync(int id);
        Task<HazardDto> CreateHazardAsync(HazardDto dto);
        Task<HazardDto?> UpdateHazardAsync(int id, HazardDto dto);
        Task<bool> DeleteHazardAsync(int id);
    }
}
