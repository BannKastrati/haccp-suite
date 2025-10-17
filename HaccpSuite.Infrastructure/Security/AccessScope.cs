using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Microsoft.EntityFrameworkCore;
using HaccpSuite.Core.Auth;
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;

namespace HaccpSuite.Infrastructure.Security
{
    public class AccessScope : IAccessScope
    {
        private readonly ApplicationDbContext _db;
        private readonly IUserContext _user;

        public AccessScope(ApplicationDbContext db, IUserContext user)
        {
            _db = db;
            _user = user;
        }

        public IQueryable<int> AllowedCompanyIds()
        {
            if (_user.Role == Role.Admin)
                return _db.Companies.AsNoTracking().Select(c => c.Id);

            if (_user.Role == Role.CompanyAdmin || _user.Role == Role.Operator)
            {
                var cid = _user.CompanyId ?? 0;
                return _db.Companies.AsNoTracking()
                                    .Where(c => c.Id == cid)
                                    .Select(c => c.Id);
            }

            return _db.Companies.AsNoTracking().Select(c => c.Id);
        }

        public Task<bool> CanAccessCompanyAsync(int companyId, CancellationToken ct = default)
            => AllowedCompanyIds().AnyAsync(id => id == companyId, ct);
    }
}
