using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;
using System.Collections.Generic;
using System.Threading.Tasks;

namespace HaccpSuite.Infrastructure.Repositories
{
    public class HazardRepository : RepositoryBase<Hazard>, IHazardRepository
    {


        public HazardRepository(ApplicationDbContext db) : base(db) { }

        public async Task<IEnumerable<Hazard>> GetAllAsync(CancellationToken ct = default)
        {
            return await _db.Hazards
                .AsNoTracking()
                .ToListAsync(ct);
        }

    }
}
