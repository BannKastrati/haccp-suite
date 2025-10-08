// HaccpSuite.Infrastructure/Data/ApplicationDbContextFactory.cs
using System.IO;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
using Microsoft.Extensions.Configuration;

// Design-time user context
using HaccpSuite.Core.Auth;
using HaccpSuite.Core.Enums;

namespace HaccpSuite.Infrastructure.Data
{
    public sealed class ApplicationDbContextFactory : IDesignTimeDbContextFactory<ApplicationDbContext>
    {
        public ApplicationDbContext CreateDbContext(string[] args)
        {
            var basePath = Directory.GetCurrentDirectory();

            var configuration = new ConfigurationBuilder()
                .SetBasePath(basePath)
                .AddJsonFile("appsettings.json", optional: true, reloadOnChange: false)
                .AddJsonFile("appsettings.Development.json", optional: true, reloadOnChange: false)
                .AddEnvironmentVariables()
                .Build();

            var connectionString =
                configuration.GetConnectionString("DefaultConnection")
                ?? "Server=(localdb)\\MSSQLLocalDB;Database=HaccpSuite;Trusted_Connection=True;MultipleActiveResultSets=true;Encrypt=False";

            var optionsBuilder = new DbContextOptionsBuilder<ApplicationDbContext>();
            optionsBuilder.UseSqlServer(connectionString);

            // EF8: nuk përdorim RelationalEventId.PendingModelChangesWarning (eksiston vetëm në EF9).

            // Provide a design-time user context (Admin => pa filtra gjatë migrimeve)
            var designUser = new UserContext
            {
                Role = Role.Admin,
                CompanyId = null,
                UserId = null
            };

            return new ApplicationDbContext(optionsBuilder.Options, designUser);
        }
    }
}
