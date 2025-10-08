using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;


namespace HaccpSuite.Infrastructure.Repositories
{
    public sealed class CompanyRepository : ICompanyRepository
    {
        private readonly ApplicationDbContext _ctx;
        public CompanyRepository(ApplicationDbContext ctx) => _ctx = ctx;

        public IQueryable<Company> Query()
            => _ctx.Companies.AsNoTracking().Include(c => c.CompanyType);
    }
}
