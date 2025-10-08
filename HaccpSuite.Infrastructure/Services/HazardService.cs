using AutoMapper;
using AutoMapper.QueryableExtensions;
using HaccpSuite.Core.Auth;
using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.Infrastructure.Services
{
    public class HazardService : IHazardService
    {
        private readonly ApplicationDbContext _context;
        private readonly IMapper _mapper;
        private readonly IUserContext _user; // NEW

        public HazardService(ApplicationDbContext context, IMapper mapper, IUserContext user) // CHANGED
        {
            _context = context;
            _mapper = mapper;
            _user = user;
        }

        public async Task<IEnumerable<HazardDto>> GetAllHazardsAsync()
        {
            var query = _context.Hazards.AsNoTracking();

            // Server-side scoping: Operator/Verifier shohin vetëm kompaninë e tyre
            if (!_user.IsAdmin && _user.CompanyId.HasValue)
                query = query.Where(h => h.CompanyId == _user.CompanyId.Value);

            return await query
                .ProjectTo<HazardDto>(_mapper.ConfigurationProvider)
                .ToListAsync();
        }

        public async Task<HazardDto?> GetHazardByIdAsync(int id)
        {
            var q = _context.Hazards.AsNoTracking().Where(h => h.Id == id);

            if (!_user.IsAdmin && _user.CompanyId.HasValue)
                q = q.Where(h => h.CompanyId == _user.CompanyId.Value);

            return await q
                .ProjectTo<HazardDto>(_mapper.ConfigurationProvider)
                .FirstOrDefaultAsync();
        }

        public async Task<HazardDto> CreateHazardAsync(HazardDto dto)
        {
            // SERVER-SOURCE-OF-TRUTH për CompanyId
            var effectiveCompanyId = dto.CompanyId > 0 ? dto.CompanyId : _user.CompanyId ?? 0;
            if (effectiveCompanyId <= 0)
                throw new ArgumentException("CompanyId is required.");

            // Operator/Verifier nuk mund të krijojnë për kompani tjetër
            if (!_user.IsAdmin && _user.CompanyId.HasValue && effectiveCompanyId != _user.CompanyId.Value)
                throw new UnauthorizedAccessException("Not allowed to create hazards for another company.");

            var companyExists = await _context.Companies.AnyAsync(c => c.Id == effectiveCompanyId);
            if (!companyExists) throw new ArgumentException("Company does not exist.");

            var entity = _mapper.Map<Hazard>(dto);
            entity.CompanyId = effectiveCompanyId;          // siguro CompanyId final
            entity.CreatedOn = DateTime.UtcNow;             // nëse e ke fushën

            _context.Hazards.Add(entity);
            await _context.SaveChangesAsync();

            return _mapper.Map<HazardDto>(entity);
        }

        public async Task<HazardDto?> UpdateHazardAsync(int id, HazardDto dto)
        {
            var entity = await _context.Hazards.FirstOrDefaultAsync(h => h.Id == id);
            if (entity == null) return null;

            // Kontroll aksesi: Operator/Verifier s’mund të prekin hazard të kompanisë tjetër
            if (!_user.IsAdmin && _user.CompanyId.HasValue && entity.CompanyId != _user.CompanyId.Value)
                throw new UnauthorizedAccessException("Not allowed to modify this hazard.");

            // Admin mund ta ndryshojë CompanyId; të tjerët jo
            if (_user.IsAdmin)
            {
                var targetCompanyId = dto.CompanyId > 0 ? dto.CompanyId : entity.CompanyId;
                if (targetCompanyId != entity.CompanyId)
                {
                    var exists = await _context.Companies.AnyAsync(c => c.Id == targetCompanyId);
                    if (!exists) throw new ArgumentException("Target company does not exist.");
                    entity.CompanyId = targetCompanyId;
                }
            }
            else
            {
                // Injoro CompanyId nga klienti për jo-admin
                dto.CompanyId = entity.CompanyId;
            }

            // Mapo fushat e tjera
            entity.Name = dto.Name;
            entity.Type = dto.Type;
            entity.Description = dto.Description;
            entity.Severity = dto.Severity;
            entity.Likelihood = dto.Likelihood;

            await _context.SaveChangesAsync();
            return _mapper.Map<HazardDto>(entity);
        }

        public async Task<bool> DeleteHazardAsync(int id)
        {
            var entity = await _context.Hazards.FirstOrDefaultAsync(h => h.Id == id);
            if (entity == null) return false;

            // Kontroll aksesi: Operator/Verifier s’mund të fshijnë të kompanisë tjetër
            if (!_user.IsAdmin && _user.CompanyId.HasValue && entity.CompanyId != _user.CompanyId.Value)
                throw new UnauthorizedAccessException("Not allowed to delete this hazard.");

            _context.Hazards.Remove(entity);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}
