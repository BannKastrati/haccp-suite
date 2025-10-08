using HaccpSuite.Core.Auth;
using HaccpSuite.Core.DTOs;               // CreateNotificationRequest
using HaccpSuite.Core.DTOs.Suppliers;
using HaccpSuite.Core.Entities;          // NotificationType, Supplier
using HaccpSuite.Core.Enums;             // SupplierApprovalStatus, Role
using HaccpSuite.Core.Interfaces;        // ISupplierService, ISupplierRepository, INotificationService
using Microsoft.EntityFrameworkCore;

namespace HaccpSuite.Infrastructure.Services
{
    public class SupplierService : ISupplierService
    {
        private readonly ISupplierRepository _repo;
        private readonly IUserContext _user;
        private readonly INotificationService _notifications;

        public SupplierService(
            ISupplierRepository repo,
            IUserContext user,
            INotificationService notifications)
        {
            _repo = repo;
            _user = user;
            _notifications = notifications;
        }

        public async Task<IReadOnlyList<SupplierListItemDto>> ListAsync(string? search)
        {
            var q = _repo.Query();

            if (!string.IsNullOrWhiteSpace(search))
            {
                var s = search.Trim();
                q = q.Where(x => x.Name.Contains(s) || (x.Email != null && x.Email.Contains(s)));
            }

            return await q
                .OrderBy(x => x.Name)
                .Select(x => new SupplierListItemDto
                {
                    Id = x.Id,
                    CompanyId = x.CompanyId,
                    Name = x.Name,
                    ContactName = x.ContactName,
                    Email = x.Email,
                    ApprovalStatus = x.ApprovalStatus.ToString(),
                    ItemsCount = x.Items.Count,
                    DocumentsCount = x.Documents.Count
                })
                .ToListAsync();
        }

        public async Task<SupplierListItemDto> CreateAsync(SupplierCreateDto dto)
        {
            // vetëm Admin krijon (kontroll roli në Controller), por ruajmë edhe këtu:
            if (_user.Role != Role.Admin)
                throw new UnauthorizedAccessException("Only Admin can create suppliers.");

            var companyId = dto.CompanyId ?? _user.CompanyId
                ?? throw new InvalidOperationException("CompanyId is required.");

            var entity = new Supplier
            {
                CompanyId = companyId,
                Name = dto.Name.Trim(),
                ContactName = string.IsNullOrWhiteSpace(dto.ContactName) ? null : dto.ContactName.Trim(),
                Email = string.IsNullOrWhiteSpace(dto.Email) ? null : dto.Email.Trim(),
                Phone = string.IsNullOrWhiteSpace(dto.Phone) ? null : dto.Phone.Trim(),
                Address = string.IsNullOrWhiteSpace(dto.Address) ? null : dto.Address.Trim(),
                Notes = string.IsNullOrWhiteSpace(dto.Notes) ? null : dto.Notes.Trim(),
                ApprovalStatus = SupplierApprovalStatus.Pending
                // CreatedOnUtc vendoset nga default-i i DB (GETUTCDATE())
            };

            await _repo.AddAsync(entity);
            await _repo.SaveChangesAsync();

            return new SupplierListItemDto
            {
                Id = entity.Id,
                CompanyId = entity.CompanyId,
                Name = entity.Name,
                ContactName = entity.ContactName,
                Email = entity.Email,
                ApprovalStatus = entity.ApprovalStatus.ToString(),
                ItemsCount = 0,
                DocumentsCount = 0
            };
        }

        public async Task<SupplierDetailDto?> GetDetailAsync(int id, CancellationToken ct = default)
        {
            // perdorim Query() dhe bëjmë Include-ët këtu
            var q = _repo.Query()
                         .AsNoTracking()
                         .Include(s => s.Company)
                         .Include(s => s.Items)
                         .Include(s => s.Documents);

            var s = await q.FirstOrDefaultAsync(x => x.Id == id, ct);
            if (s == null) return null;

            return new SupplierDetailDto
            {
                Id = s.Id,
                CompanyId = s.CompanyId,
                CompanyName = s.Company?.Name ?? $"Company #{s.CompanyId}",
                Name = s.Name,
                ContactName = s.ContactName,
                Email = s.Email,
                Phone = s.Phone,
                Address = s.Address,
                Notes = s.Notes,
                ApprovalStatus = s.ApprovalStatus.ToString(),
                ItemsCount = s.Items?.Count ?? 0,
                DocumentsCount = s.Documents?.Count ?? 0,
                Documents = (s.Documents ?? new List<SupplierDocument>())
                    .OrderByDescending(d => d.UploadedAtUtc)
                    .Select(d => new SupplierDocumentDto
                    {
                        Id = d.Id,
                        Type = d.Type.ToString(),
                        Status = d.Status.ToString(),
                        FileUrl = d.FileUrl,
                        UploadedAtUtc = d.UploadedAtUtc,
                        UploadedByUserId = d.UploadedByUserId,
                        VerifiedByUserId = d.VerifiedByUserId,
                        VerifiedAtUtc = d.VerifiedAtUtc,
                        ExpiresOnUtc = d.ExpiresOnUtc,
                        Notes = d.Notes
                    })
                    .ToList()
            };
        }

        public async Task<SupplierListItemDto?> ApproveAsync(int supplierId, int? verifierUserId = null)
        {
            var s = await _repo.FindByIdAsync(supplierId);
            if (s == null) return null;

            var old = s.ApprovalStatus;
            s.ApprovalStatus = SupplierApprovalStatus.Approved;

            await _repo.SaveChangesAsync();

            // 🔔 Notification
            await SendStatusNotificationAsync(
                targetUserId: verifierUserId ?? (_user?.UserId ?? 0),
                supplier: s,
                oldStatus: old,
                newStatus: s.ApprovalStatus
            );

            return MapToListItemDto(s);
        }

        public async Task<SupplierListItemDto?> RejectAsync(int supplierId, string? reason = null, int? verifierUserId = null)
        {
            var s = await _repo.FindByIdAsync(supplierId);
            if (s == null) return null;

            var old = s.ApprovalStatus;
            s.ApprovalStatus = SupplierApprovalStatus.Rejected;
            // nëse ke fushë për koment, ruaje reason (p.sh. s.ApprovalNote = reason);

            await _repo.SaveChangesAsync();

            // 🔔 Notification (me reason në message nëse ekziston)
            await SendStatusNotificationAsync(
                targetUserId: verifierUserId ?? (_user?.UserId ?? 0),
                supplier: s,
                oldStatus: old,
                newStatus: s.ApprovalStatus,
                extraMessage: string.IsNullOrWhiteSpace(reason) ? null : $"Reason: {reason}"
            );

            return MapToListItemDto(s);
        }

        public async Task<SupplierListItemDto?> SetStatusAsync(int id, string status, CancellationToken ct = default)
        {
            var entity = await _repo.FindByIdAsync(id);
            if (entity == null) return null;

            // Provo të parsojme string → enum (case-insensitive)
            if (!Enum.TryParse<SupplierApprovalStatus>(status?.Trim(), ignoreCase: true, out var parsed))
            {
                // Lejojmë edhe sinonime të shkurtra
                var s = (status ?? "").Trim().ToLowerInvariant();
                parsed = s switch
                {
                    "approve" or "approved" => SupplierApprovalStatus.Approved,
                    "reject" or "rejected" => SupplierApprovalStatus.Rejected,
                    "pending" or "awaiting" => SupplierApprovalStatus.Pending,
                    _ => throw new ArgumentException("Invalid status value. Use Approved, Rejected or Pending.")
                };
            }

            var old = entity.ApprovalStatus;
            if (old == parsed)
            {
                // asgjë s'ka ndryshuar — kthe DTO pa njoftim
                return MapToListItemDto(entity);
            }

            entity.ApprovalStatus = parsed;
            await _repo.SaveChangesAsync();

            // 🔔 Notification për ndryshimin
            await SendStatusNotificationAsync(
                targetUserId: _user?.UserId ?? 0,
                supplier: entity,
                oldStatus: old,
                newStatus: parsed
            );

            return MapToListItemDto(entity);
        }

        // ----------------- Helpers -----------------

        private async Task SendStatusNotificationAsync(
            int targetUserId,
            Supplier supplier,
            SupplierApprovalStatus oldStatus,
            SupplierApprovalStatus newStatus,
            string? extraMessage = null)
        {
            if (targetUserId <= 0) return; // s'kemi target user

            var (title, ntype) = newStatus switch
            {
                SupplierApprovalStatus.Approved => ($"Supplier '{supplier.Name}' u aprovua", NotificationType.Success),
                SupplierApprovalStatus.Rejected => ($"Supplier '{supplier.Name}' u refuzua", NotificationType.Warning),
                SupplierApprovalStatus.Pending => ($"Supplier '{supplier.Name}' u kalua në Pending", NotificationType.Info),
                _ => ($"Supplier '{supplier.Name}' ndryshoi statusin", NotificationType.Info)
            };

            var msg = $"Status: {oldStatus} → {newStatus}";
            if (!string.IsNullOrWhiteSpace(extraMessage))
                msg += $" • {extraMessage}";

            await _notifications.CreateAsync(new CreateNotificationRequest
            {
                UserId = targetUserId,
                Title = title,
                Message = msg,
                Type = ntype,
                RelatedEntityType = "Supplier",
                RelatedEntityId = supplier.Id
            });
        }

        private static SupplierListItemDto MapToListItemDto(Supplier s)
        {
            return new SupplierListItemDto
            {
                Id = s.Id,
                Name = s.Name ?? "",
                ContactName = s.ContactName,
                Email = s.Email,
                ApprovalStatus = s.ApprovalStatus.ToString(),
                ItemsCount = 0,
                DocumentsCount = 0
            };
        }
    }
}
