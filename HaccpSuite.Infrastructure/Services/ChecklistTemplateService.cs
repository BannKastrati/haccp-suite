
using HaccpSuite.Core.DTOs;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Interfaces;

namespace HaccpSuite.Infrastructure.Services
{
    public class ChecklistTemplateService : IChecklistTemplateService
    {
        private readonly IChecklistTemplateRepository _repo;

        public ChecklistTemplateService(IChecklistTemplateRepository repo) => _repo = repo;

        public async Task<ChecklistTemplateDetailDto?> GetAsync(int id, CancellationToken ct = default)
        {
            var e = await _repo.GetAsync(id, ct);
            if (e == null) return null;

            return new ChecklistTemplateDetailDto
            {
                Id = e.Id,
                CompanyId = e.CompanyId,
                Name = e.Name,
                Description = e.Description,
                IsActive = e.IsActive,
                CreatedOn = e.CreatedOn,
                Items = (e.Items ?? new List<ChecklistTemplateItem>())
                    .OrderBy(i => i.Order)
                    .Select(i => new ChecklistTemplateItemDetailDto
                    {
                        Id = i.Id,
                        Order = i.Order,
                        Text = i.Text ?? string.Empty,
                        Type = i.Type,
                        IsRequired = i.Required,
                        MinValue = i.MinValue,  
                        MaxValue = i.MaxValue    
                    })
                    .ToList()
            };
        }

        public async Task<int> CreateAsync(ChecklistTemplateCreateDto dto, CancellationToken ct = default)
        {
            var entity = new ChecklistTemplate
            {
                CompanyId = dto.CompanyId,
                Name = dto.Name?.Trim() ?? string.Empty,
                Description = dto.Description,
                IsActive = dto.IsActive,
            };

            int order = 1;
            foreach (var d in dto.Items ?? Enumerable.Empty<ChecklistTemplateItemDto>())
            {
                entity.Items.Add(new ChecklistTemplateItem
                {
                    Order = d.Order > 0 ? d.Order : order++,
                    Text = d.Text ?? string.Empty,
                    Type = d.Type,
                    Required = d.Required,
                    MinValue = d.MinValue,   // double?
                    MaxValue = d.MaxValue    // double?
                    // pa Options
                });
            }

            await _repo.AddAsync(entity, ct);
            return entity.Id;
        }

        public async Task UpdateAsync(int id, ChecklistTemplateUpdateDto dto, CancellationToken ct = default)
        {
            var entity = await _repo.GetAsync(id, ct) ?? throw new KeyNotFoundException("Template not found.");

            entity.Name = dto.Name?.Trim() ?? entity.Name;
            entity.Description = dto.Description;
            entity.IsActive = dto.IsActive;

            var incoming = (dto.Items ?? new List<ChecklistTemplateItemDto>())
                .OrderBy(i => i.Order)
                .ToList();

            var byId = entity.Items.ToDictionary(i => i.Id);
            int nextOrder = 1;

            foreach (var d in incoming)
            {
                if (d.Id > 0 && byId.TryGetValue(d.Id, out var it))
                {
                    it.Order = d.Order > 0 ? d.Order : nextOrder++;
                    it.Text = d.Text ?? string.Empty;
                    it.Type = d.Type;
                    it.Required = d.Required;
                    it.MinValue = d.MinValue;
                    it.MaxValue = d.MaxValue;
                }
                else
                {
                    entity.Items.Add(new ChecklistTemplateItem
                    {
                        Order = d.Order > 0 ? d.Order : nextOrder++,
                        Text = d.Text ?? string.Empty,
                        Type = d.Type,
                        Required = d.Required,
                        MinValue = d.MinValue,
                        MaxValue = d.MaxValue
                    });
                }
            }

            var keepIds = incoming.Where(x => x.Id > 0)
                      .Select(x => x.Id)
                      .ToHashSet();
            entity.Items = entity.Items
                .Where(i => i.Id == 0 || keepIds.Contains(i.Id))
                .OrderBy(i => i.Order)
                .ToList();

            await _repo.UpdateAsync(entity, ct);
        }

        public Task DeleteAsync(int id, CancellationToken ct = default)
            => _repo.DeleteAsync(id, ct);
    }
}
