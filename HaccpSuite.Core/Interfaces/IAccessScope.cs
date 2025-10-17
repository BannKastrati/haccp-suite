using System.Linq;
using System.Threading;
using System.Threading.Tasks;

namespace HaccpSuite.Core.Interfaces
{
    public interface IAccessScope
    {
        IQueryable<int> AllowedCompanyIds();
        Task<bool> CanAccessCompanyAsync(int companyId, CancellationToken ct = default);
    }
}
