using System.Text;

namespace JobConnect.API.Services;

public interface IFileStorageService
{
    Task<(string StoredFileName, string RelativePath, string ContentType, long SizeBytes)> SaveDocumentAsync(
        IFormFile file, int jobSeekerProfileId, CancellationToken ct = default);

    Task<string> SaveLogoAsync(IFormFile file, int employerProfileId, CancellationToken ct = default);
    string? FindLogoPath(int employerProfileId);
    Task<byte[]> ReadFileAsync(string relativePath, CancellationToken ct = default);
    bool FileExists(string relativePath);
    void DeleteFile(string relativePath);
    string ResolveSafePath(string relativePath);
}

public class FileStorageService : IFileStorageService
{
    private readonly string _storageRoot;
    private readonly long _maxDocumentSize;
    private readonly long _maxLogoSize;
    private readonly HashSet<string> _allowedDocumentExtensions;
    private readonly HashSet<string> _allowedImageExtensions;

    public FileStorageService(IWebHostEnvironment env, IConfiguration configuration)
    {
        var configuredRoot = configuration["FileUpload:StorageRoot"] ?? "Uploads";
        _storageRoot = Path.IsPathRooted(configuredRoot)
            ? configuredRoot
            : Path.GetFullPath(Path.Combine(env.ContentRootPath, configuredRoot));

        _maxDocumentSize = configuration.GetValue<long>("FileUpload:MaxFileSizeBytes", 5 * 1024 * 1024);
        _maxLogoSize = configuration.GetValue<long>("FileUpload:MaxLogoSizeBytes", 2 * 1024 * 1024);

        _allowedDocumentExtensions = (configuration.GetSection("FileUpload:AllowedDocumentExtensions").Get<string[]>()
            ?? [".pdf", ".docx"])
            .Select(e => e.ToLowerInvariant())
            .ToHashSet();

        _allowedImageExtensions = (configuration.GetSection("FileUpload:AllowedImageExtensions").Get<string[]>()
            ?? [".png", ".jpg", ".jpeg", ".webp"])
            .Select(e => e.ToLowerInvariant())
            .ToHashSet();

        Directory.CreateDirectory(Path.Combine(_storageRoot, "documents"));
        Directory.CreateDirectory(Path.Combine(_storageRoot, "logos"));
    }

    public async Task<(string StoredFileName, string RelativePath, string ContentType, long SizeBytes)> SaveDocumentAsync(
        IFormFile file, int jobSeekerProfileId, CancellationToken ct = default)
    {
        if (file.Length <= 0)
            throw new ArgumentException("The uploaded file is empty.");
        if (file.Length > _maxDocumentSize)
            throw new ArgumentException($"File exceeds maximum allowed size of {_maxDocumentSize / (1024 * 1024)} MB.");

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!_allowedDocumentExtensions.Contains(ext))
            throw new ArgumentException($"Unsupported file format '{ext}'. Allowed formats: {string.Join(", ", _allowedDocumentExtensions)}.");

        await ValidateMagicBytesAsync(file, ext, ct);

        var storedName = $"js{jobSeekerProfileId}_{Guid.NewGuid():N}{ext}";
        var relativePath = Path.Combine("documents", storedName).Replace('\\', '/');
        var fullPath = ResolveSafePath(relativePath);

        Directory.CreateDirectory(Path.GetDirectoryName(fullPath)!);
        await using (var stream = new FileStream(fullPath, FileMode.Create, FileAccess.Write, FileShare.None))
        {
            await file.CopyToAsync(stream, ct);
        }

        var contentType = ext == ".pdf"
            ? "application/pdf"
            : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

        return (storedName, relativePath, contentType, file.Length);
    }

    public async Task<string> SaveLogoAsync(IFormFile file, int employerProfileId, CancellationToken ct = default)
    {
        if (file.Length <= 0)
            throw new ArgumentException("The uploaded image is empty.");
        if (file.Length > _maxLogoSize)
            throw new ArgumentException($"Image exceeds maximum allowed size of {_maxLogoSize / (1024 * 1024)} MB.");

        var ext = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!_allowedImageExtensions.Contains(ext))
            throw new ArgumentException($"Unsupported image format '{ext}'. Allowed: {string.Join(", ", _allowedImageExtensions)}.");

        // Remove any previous logo for this employer (conventional path keeps EmployerProfiles strictly 3NF)
        var logosDir = Path.Combine(_storageRoot, "logos");
        foreach (var existing in Directory.GetFiles(logosDir, $"org{employerProfileId}.*"))
            File.Delete(existing);

        var relativePath = Path.Combine("logos", $"org{employerProfileId}{ext}").Replace('\\', '/');
        var fullPath = ResolveSafePath(relativePath);
        await using (var stream = new FileStream(fullPath, FileMode.Create, FileAccess.Write, FileShare.None))
        {
            await file.CopyToAsync(stream, ct);
        }

        return relativePath;
    }

    public string? FindLogoPath(int employerProfileId)
    {
        var logosDir = Path.Combine(_storageRoot, "logos");
        if (!Directory.Exists(logosDir)) return null;
        var match = Directory.GetFiles(logosDir, $"org{employerProfileId}.*").FirstOrDefault();
        return match is null ? null : Path.Combine("logos", Path.GetFileName(match)).Replace('\\', '/');
    }

    public async Task<byte[]> ReadFileAsync(string relativePath, CancellationToken ct = default)
    {
        var fullPath = ResolveSafePath(relativePath);
        if (!File.Exists(fullPath))
            throw new FileNotFoundException("Stored file could not be found.");
        return await File.ReadAllBytesAsync(fullPath, ct);
    }

    public bool FileExists(string relativePath)
    {
        try { return File.Exists(ResolveSafePath(relativePath)); }
        catch { return false; }
    }

    public void DeleteFile(string relativePath)
    {
        try
        {
            var fullPath = ResolveSafePath(relativePath);
            if (File.Exists(fullPath)) File.Delete(fullPath);
        }
        catch { }
    }

    public string ResolveSafePath(string relativePath)
    {
        var normalized = relativePath.Replace('/', Path.DirectorySeparatorChar).TrimStart(Path.DirectorySeparatorChar);
        var combined = Path.GetFullPath(Path.Combine(_storageRoot, normalized));
        if (!combined.StartsWith(_storageRoot, StringComparison.OrdinalIgnoreCase))
            throw new UnauthorizedAccessException("Invalid file storage path.");
        return combined;
    }

    private static async Task ValidateMagicBytesAsync(IFormFile file, string ext, CancellationToken ct)
    {
        var header = new byte[5];
        await using var stream = file.OpenReadStream();
        var read = await stream.ReadAsync(header.AsMemory(0, 5), ct);

        if (ext == ".pdf")
        {
            if (read < 5 || Encoding.ASCII.GetString(header, 0, 5) != "%PDF-")
                throw new ArgumentException("The uploaded file is not a valid PDF document.");
        }
        else if (ext == ".docx")
        {
            if (read < 4 || header[0] != 0x50 || header[1] != 0x4B || header[2] != 0x03 || header[3] != 0x04)
                throw new ArgumentException("The uploaded file is not a valid DOCX document.");
        }
    }
}
