using HaccpSuite.Core.Auth;
using HaccpSuite.Core.DTOs.Suppliers;
using HaccpSuite.Core.Entities;
using HaccpSuite.Core.Enums;
using HaccpSuite.Core.Interfaces;

using HaccpSuite.Infrastructure.Files; // IFileStorage

namespace HaccpSuite.Infrastructure.Services
{
    public sealed class SupplierDocumentService : ISupplierDocumentService
    {
        private readonly ISupplierDocumentRepository _repo;
        private readonly IFileStorage _files;
        private readonly IUserContext _user;
        private readonly TimeProvider _time;
        private readonly IAuditService _audit;

        public SupplierDocumentService(
            ISupplierDocumentRepository repo,
            IFileStorage files,
            IUserContext user,
            TimeProvider time,
            IAuditService audit)
        {
            _repo = repo;
            _files = files;
            _user = user;
            _time = time;
            _audit = audit;
        }

        public async Task<(List<SupplierDocumentSummaryDto> Items, int Total)> ListPagedAsync(
            int supplierId, int page, int pageSize, CancellationToken ct = default)
        {
            var (items, total) = await _repo.PagedBySupplierAsync(supplierId, page, pageSize, ct);

            var list = items.Select(d => new SupplierDocumentSummaryDto
            {
                Id = d.Id,
                SupplierId = d.SupplierId,
                Type = d.Type,
                Status = d.Status,
                FileUrl = d.FileUrl ?? "",
                UploadedAtUtc = d.UploadedAtUtc,
                ExpiresOnUtc = d.ExpiresOnUtc,
                Notes = d.Notes
            }).ToList();

            return (list, total);
        }

        public async Task<SupplierDocumentDto?> GetAsync(int id, CancellationToken ct = default)
        {
            var d = await _repo.FindByIdAsync(id, ct);
            if (d == null) return null;

            return new SupplierDocumentDto
            {
                Id = d.Id,
                Type = d.Type.ToString(),
                Status = d.Status.ToString(),
                FileUrl = d.FileUrl ?? "",
                UploadedAtUtc = d.UploadedAtUtc,
                UploadedByUserId = d.UploadedByUserId,
                VerifiedByUserId = d.VerifiedByUserId,
                VerifiedAtUtc = d.VerifiedAtUtc,
                ExpiresOnUtc = d.ExpiresOnUtc,
                Notes = d.Notes
            };
        }

        public async Task<SupplierDocumentDto> UploadAsync(
            int supplierId,
            SupplierDocumentUploadDto dto,
            CancellationToken ct = default)
        {
            if (dto.File is null || dto.File.Length == 0)
                throw new ArgumentException("File is required.", nameof(dto.File));

            // Parse Type nga string → enum (tolerant)
            var type = SupplierDocumentType.Other;
            if (!string.IsNullOrWhiteSpace(dto.Type))
            {
                var s = dto.Type.Trim();
                if (!Enum.TryParse(s, ignoreCase: true, out type))
                    type = SupplierDocumentType.Other;
            }

            // Ruaj skedarin (p.sh. /wwwroot/uploads/suppliers/{supplierId}/...)
            var url = await _files.SaveAsync(dto.File, $"uploads/suppliers/{supplierId}");

            var now = _time.GetUtcNow().UtcDateTime;
            var entity = new SupplierDocument
            {
                SupplierId = supplierId,
                Type = type,
                Status = SupplierDocumentStatus.Uploaded,
                FileUrl = url,
                UploadedAtUtc = now,
                UploadedByUserId = _user.UserId ?? 0,
                ExpiresOnUtc = dto.ExpiresOnUtc,
                Notes = string.IsNullOrWhiteSpace(dto.Notes) ? null : dto.Notes!.Trim()
            };

            await _repo.AddAsync(entity, ct);
            await _repo.SaveChangesAsync(ct);
            await _audit.DocumentUploadedAsync(entity.Id, supplierId, new { entity.Type, entity.FileUrl, entity.ExpiresOnUtc });

            return new SupplierDocumentDto
            {
                Id = entity.Id,
                Type = entity.Type.ToString(),
                Status = entity.Status.ToString(),
                FileUrl = entity.FileUrl ?? "",
                UploadedAtUtc = entity.UploadedAtUtc,
                UploadedByUserId = entity.UploadedByUserId,
                VerifiedByUserId = entity.VerifiedByUserId,
                VerifiedAtUtc = entity.VerifiedAtUtc,
                ExpiresOnUtc = entity.ExpiresOnUtc,
                Notes = entity.Notes
            };
        }

        public async Task<bool> DeleteAsync(int id, CancellationToken ct = default)
        {
            // vetëm Admin ose Verifier
            if (!(_user.IsAdmin || _user.IsVerifier))
                throw new UnauthorizedAccessException("Only Admin/Verifier can delete documents.");

            var entity = await _repo.FindByIdAsync(id, ct);
            if (entity == null) return false;

            // fshij file-in, nëse ka url
            if (!string.IsNullOrWhiteSpace(entity.FileUrl))
            {
                try { await _files.DeleteAsync(entity.FileUrl!); }
                catch { /* swallow – file may not exist */ }
            }

            _repo.Remove(entity);
            await _repo.SaveChangesAsync(ct);
            await _audit.DocumentDeletedAsync(entity.Id, _user.UserId, new { entity.FileUrl });
            return true;
        }
        public async Task<SupplierDocumentDto?> SetStatusAsync(int documentId, SupplierDocumentStatus status, string? notes, CancellationToken ct = default)
        {
            if (!(_user.IsAdmin || _user.IsVerifier))
                throw new UnauthorizedAccessException("Only Admin/Verifier can change document status.");

            var doc = await _repo.FindByIdAsync(documentId, ct);
            if (doc is null) return null;

            if (status != SupplierDocumentStatus.Verified &&
                status != SupplierDocumentStatus.Rejected)
                throw new ArgumentException("Only Verified or Rejected are allowed.", nameof(status));

            var prev = doc.Status; // 👈 ruaje statusin e vjetër

            doc.Status = status;
            doc.VerifiedByUserId = _user.UserId ?? 0;
            doc.VerifiedAtUtc = _time.GetUtcNow().UtcDateTime;
            if (!string.IsNullOrWhiteSpace(notes))
                doc.Notes = notes.Trim();

            await _repo.SaveChangesAsync(ct);

            // 👇 AUDIT: pas ruajtjes
            if (status == SupplierDocumentStatus.Verified)
                await _audit.DocumentVerifiedAsync(doc.Id, _user.UserId ?? 0, new { previous = prev.ToString(), notes });
            else
                await _audit.DocumentRejectedAsync(doc.Id, _user.UserId ?? 0, new { previous = prev.ToString(), notes });

            return new SupplierDocumentDto
            {
                Id = doc.Id,
                Type = doc.Type.ToString(),
                Status = doc.Status.ToString(),
                FileUrl = doc.FileUrl ?? "",
                UploadedAtUtc = doc.UploadedAtUtc,
                UploadedByUserId = doc.UploadedByUserId,
                VerifiedByUserId = doc.VerifiedByUserId,
                VerifiedAtUtc = doc.VerifiedAtUtc,
                ExpiresOnUtc = doc.ExpiresOnUtc,
                Notes = doc.Notes
            };
        }
    }
}
