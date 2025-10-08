using AutoMapper;
using AutoMapper.QueryableExtensions;
using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;
using HaccpSuite.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.Infrastructure.Services
{
    public class CompanyService : ICompanyService
    {
        private readonly ApplicationDbContext _context;
        private readonly ICompanyRepository _repo;
        private readonly IMapper _mapper;

        public CompanyService(
            ApplicationDbContext context,
            ICompanyRepository companyRepository,
            IMapper mapper)
        {
            _context = context;
            _mapper = mapper;
            _repo = companyRepository;
        }


        public async Task<IEnumerable<CompanyDto>> GetAllCompaniesAsync()
        {
            // ProjectTo will fetch CompanyType.Name automatically via mapping (if configured)
            return await _context.Companies
                .AsNoTracking()
                .ProjectTo<CompanyDto>(_mapper.ConfigurationProvider)
                .ToListAsync();
        }

        public async Task<CompanyDto?> GetCompanyByIdAsync(int id)
        {
            return await _context.Companies
                .AsNoTracking()
                .Where(c => c.Id == id)
                .ProjectTo<CompanyDto>(_mapper.ConfigurationProvider)
                .FirstOrDefaultAsync();
        }

        public async Task<IEnumerable<CompanyTypeDto>> GetCompanyTypesAsync()
        {
            return await _context.CompanyTypes
                .AsNoTracking()
                .ProjectTo<CompanyTypeDto>(_mapper.ConfigurationProvider)
                .ToListAsync();
        }


        public async Task<CompanyDto> CreateCompanyAsync(CompanyDto dto)
        {
            var entity = _mapper.Map<Company>(dto);
            _context.Companies.Add(entity);
            await _context.SaveChangesAsync();
            return _mapper.Map<CompanyDto>(entity);
        }

        public async Task<CompanyDto?> UpdateCompanyAsync(int id, CompanyDto dto)
        {
            var entity = await _context.Companies.FindAsync(id);
            if (entity == null) return null;

            _mapper.Map(dto, entity);
            await _context.SaveChangesAsync();
            return _mapper.Map<CompanyDto>(entity);
        }

        public async Task<bool> DeleteCompanyAsync(int id)
        {
            var entity = await _context.Companies.FindAsync(id);
            if (entity == null) return false;

            _context.Companies.Remove(entity);
            await _context.SaveChangesAsync();
            return true;
        }

        // -------- Search / Sort / Page (moved from controller) --------

        public async Task<PagedResult<CompanyListItemDto>> SearchAsync(CompanyQueryDto query)
        {
            // Normalize inputs: prefer Search, fallback to Q
            var search = !string.IsNullOrWhiteSpace(query.Search)
                ? query.Search!.Trim()
                : (query.Q ?? string.Empty).Trim();

            var page = query.Page <= 0 ? 1 : query.Page;
            var size = query.PageSize <= 0 ? 10 : query.PageSize;

            // Base query
            var q = _context.Companies.AsNoTracking().AsQueryable();

            // Text filter across Name, Description, CompanyType.Name
            if (!string.IsNullOrEmpty(search))
            {
                var like = $"%{search}%";
                q = q.Where(c =>
                    EF.Functions.Like(c.Name, like) ||
                    (c.Description != null && EF.Functions.Like(c.Description, like)) ||
                    (c.CompanyType != null && EF.Functions.Like(c.CompanyType.Name, like))
                );
            }

            // Optional type filter (?typeId=)
            if (query.TypeId.HasValue)
            {
                q = q.Where(c => c.CompanyTypeId == query.TypeId.Value);
            }

            // Sorting
            var sortKey = (query.Sort ?? "name").ToLowerInvariant();
            q = sortKey switch
            {
                "type" => query.Desc
                    ? q.OrderByDescending(c => c.CompanyType!.Name).ThenBy(c => c.Name)
                    : q.OrderBy(c => c.CompanyType!.Name).ThenBy(c => c.Name),
                _ => query.Desc
                    ? q.OrderByDescending(c => c.Name)
                    : q.OrderBy(c => c.Name)
            };

            var total = await q.CountAsync();

            var items = await q
                .Skip((page - 1) * size)
                .Take(size)
                .ProjectTo<CompanyListItemDto>(_mapper.ConfigurationProvider)
                .ToListAsync();

            return new PagedResult<CompanyListItemDto>
            {
                Page = page,
                PageSize = size,
                Total = total,
                Items = items
            };
        }


    }
}
