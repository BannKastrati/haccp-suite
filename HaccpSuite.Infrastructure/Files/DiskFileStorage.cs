using System.IO;
using Microsoft.AspNetCore.Hosting;   // IWebHostEnvironment
using Microsoft.AspNetCore.Http;      // IFormFile
using Microsoft.Extensions.Logging;

namespace HaccpSuite.Infrastructure.Files
{
    public interface IFileStorage
    {
        Task<string> SaveAsync(IFormFile file, string folder);
        Task DeleteAsync(string url);
    }

    public sealed class DiskFileStorage : IFileStorage
    {
        private readonly IWebHostEnvironment _env;
        private readonly ILogger<DiskFileStorage> _log;

        public DiskFileStorage(IWebHostEnvironment env, ILogger<DiskFileStorage> log)
        {
            _env = env;
            _log = log;
        }

        public async Task<string> SaveAsync(IFormFile file, string folder)
        {
            var webroot = _env.WebRootPath ?? Path.Combine(_env.ContentRootPath, "wwwroot");
            var root = Path.Combine(webroot, folder);
            Directory.CreateDirectory(root);

            var name = $"{Guid.NewGuid():N}{Path.GetExtension(file.FileName)}";
            var path = Path.Combine(root, name);

            using (var fs = new FileStream(path, FileMode.Create))
                await file.CopyToAsync(fs);

            // url relative për frontend-in
            return $"/{folder.Replace("\\", "/")}/{name}";
        }

        public Task DeleteAsync(string url)
        {
            try
            {
                var webroot = _env.WebRootPath ?? Path.Combine(_env.ContentRootPath, "wwwroot");
                var local = url.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
                var path = Path.Combine(webroot, local);
                if (File.Exists(path)) File.Delete(path);
            }
            catch (Exception ex)
            {
                _log.LogWarning(ex, "Delete failed for {Url}", url);
            }
            return Task.CompletedTask;
        }
    }
}
