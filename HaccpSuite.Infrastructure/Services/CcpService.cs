using AutoMapper;
using AutoMapper.QueryableExtensions;
using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.Infrastructure.Services
{
    public class CcpService : ICcpService
    {
        private readonly ApplicationDbContext _context;
        private readonly IMapper _mapper;

        public CcpService(ApplicationDbContext context, IMapper mapper)
        {
            _context = context;
            _mapper = mapper;
        }

        public async Task<IEnumerable<CcpDto>> GetAllCcpsAsync()
        {
            return await _context.Ccps
                .Include(c => c.Hazard)
                .ProjectTo<CcpDto>(_mapper.ConfigurationProvider)
                .ToListAsync();
        }

        public async Task<CcpDto?> GetCcpByIdAsync(int id)
        {
            return await _context.Ccps
                .Include(c => c.Hazard)
                .Where(c => c.Id == id)
                .ProjectTo<CcpDto>(_mapper.ConfigurationProvider)
                .FirstOrDefaultAsync();
        }

        public async Task<CcpDto> CreateCcpAsync(CcpDto dto)
        {
            var entity = _mapper.Map<Ccp>(dto);
            _context.Ccps.Add(entity);
            await _context.SaveChangesAsync();
            return _mapper.Map<CcpDto>(entity);
        }

        public async Task<CcpDto?> UpdateCcpAsync(int id, CcpDto dto)
        {
            var entity = await _context.Ccps.FindAsync(id);
            if (entity == null) return null;

            _mapper.Map(dto, entity); // maps onto existing entity
            await _context.SaveChangesAsync();

            return _mapper.Map<CcpDto>(entity);
        }

        public async Task<bool> DeleteCcpAsync(int id)
        {
            var entity = await _context.Ccps.FindAsync(id);
            if (entity == null) return false;

            _context.Ccps.Remove(entity);
            await _context.SaveChangesAsync();
            return true;
        }

        public async Task<IEnumerable<CcpDto>> GetCcpsByCompanyAsync(int companyId)
        {
            return await _context.Ccps
                .AsNoTracking()
                .Where(c => c.CompanyId == companyId)
                .ProjectTo<CcpDto>(_mapper.ConfigurationProvider)
                .ToListAsync();
        }
    }
}
