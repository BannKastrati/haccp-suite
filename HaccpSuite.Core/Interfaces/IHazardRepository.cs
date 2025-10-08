using HaccpSuite.Core.Entities;

namespace HaccpSuite.Core.Interfaces;

public interface IHazardRepository : IRepository<Hazard> 
{
    Task<IEnumerable<Hazard>> GetAllAsync(CancellationToken ct = default);
}
