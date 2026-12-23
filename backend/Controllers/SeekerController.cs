using JobConnect.API.Data;
using JobConnect.API.DTOs;
using JobConnect.API.Helpers;
using JobConnect.API.Models;
using JobConnect.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace JobConnect.API.Controllers;

[ApiController]
[Route("api/seeker")]
[Authorize(Roles = RoleNames.JobSeeker)]
public class SeekerController(
    JobConnectDbContext db,
    IFileStorageService fileStorage,
    IAuditLogService auditLog) : ControllerBase
{
    [HttpGet("profile")]
    public async Task<IActionResult> GetProfile(CancellationToken ct)
    {
        var userId = User.GetUserId();
        var user = await db.Users
            .AsNoTracking()
            .Include(u => u.JobSeekerProfile)!.ThenInclude(p => p!.Documents)
            .FirstOrDefaultAsync(u => u.UserID == userId, ct);

        if (user?.JobSeekerProfile is null)
            return NotFound(new ApiErrorResponse("Job seeker profile not found.", StatusCode: 404));

        return Ok(MapProfile(user, user.JobSeekerProfile));
    }

    [HttpPut("profile")]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateSeekerProfileRequest request, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var user = await db.Users
            .Include(u => u.JobSeekerProfile)!.ThenInclude(p => p!.Documents)
            .FirstOrDefaultAsync(u => u.UserID == userId, ct);

        if (user?.JobSeekerProfile is null)
            return NotFound(new ApiErrorResponse("Job seeker profile not found.", StatusCode: 404));

        user.FirstName = request.FirstName.Trim();
        user.LastName = request.LastName.Trim();
        user.PhoneNumber = request.PhoneNumber?.Trim();
        user.UpdatedAt = DateTime.UtcNow;

        var p = user.JobSeekerProfile;
        p.DateOfBirth = request.DateOfBirth;
        p.Gender = string.IsNullOrWhiteSpace(request.Gender) ? null : request.Gender.Trim();
        p.Address = request.Address?.Trim();
        p.ProfessionalSummary = request.ProfessionalSummary?.Trim();
        p.Education = request.Education?.Trim();
        p.ExperienceYears = request.ExperienceYears;

        await db.SaveChangesAsync(ct);
        await auditLog.LogAsync(userId, "SEEKER_PROFILE_UPDATED", "JobSeekerProfile", p.JobSeekerProfileID.ToString(),
            $"Updated profile for {user.FullName}.", HttpContext.Connection.RemoteIpAddress?.ToString(), ct);

        return Ok(MapProfile(user, p));
    }

    [HttpGet("documents")]
    public async Task<IActionResult> GetDocuments(CancellationToken ct)
    {
        var userId = User.GetUserId();
        var profileId = await db.JobSeekerProfiles
            .Where(p => p.UserID == userId)
            .Select(p => (int?)p.JobSeekerProfileID)
            .FirstOrDefaultAsync(ct);

        if (profileId is null) return Ok(Array.Empty<DocumentDto>());

        var docs = await db.Documents
            .AsNoTracking()
            .Where(d => d.JobSeekerProfileID == profileId.Value)
            .OrderByDescending(d => d.UploadedAt)
            .Select(d => new DocumentDto(d.DocumentID, d.DocumentType, d.OriginalFileName, d.ContentType, d.FileSizeBytes, d.UploadedAt))
            .ToListAsync(ct);

        return Ok(docs);
    }

    [HttpPost("documents")]
    public async Task<IActionResult> UploadDocument(
        [FromForm] IFormFile file,
        [FromForm] string documentType = DocumentTypes.CV,
        CancellationToken ct = default)
    {
        var userId = User.GetUserId();
        var profile = await db.JobSeekerProfiles.FirstOrDefaultAsync(p => p.UserID == userId, ct);
        if (profile is null) return NotFound(new ApiErrorResponse("Job seeker profile not found.", StatusCode: 404));

        if (file is null) return BadRequest(new ApiErrorResponse("Please select a file to upload.", StatusCode: 400));

        var normalizedType = DocumentTypes.All.FirstOrDefault(t =>
            t.Equals(documentType?.Trim(), StringComparison.OrdinalIgnoreCase)) ?? DocumentTypes.Other;

        var (_, relativePath, contentType, sizeBytes) = await fileStorage.SaveDocumentAsync(file, profile.JobSeekerProfileID, ct);

        var doc = new Document
        {
            JobSeekerProfileID = profile.JobSeekerProfileID,
            DocumentType = normalizedType,
            OriginalFileName = Path.GetFileName(file.FileName),
            StoredFilePath = relativePath,
            ContentType = contentType,
            FileSizeBytes = sizeBytes,
            UploadedAt = DateTime.UtcNow
        };

        db.Documents.Add(doc);
        await db.SaveChangesAsync(ct);
        await auditLog.LogAsync(userId, "DOCUMENT_UPLOADED", "Document", doc.DocumentID.ToString(),
            $"Uploaded {doc.DocumentType} '{doc.OriginalFileName}'.", HttpContext.Connection.RemoteIpAddress?.ToString(), ct);

        return StatusCode(StatusCodes.Status201Created, new DocumentDto(
            doc.DocumentID, doc.DocumentType, doc.OriginalFileName, doc.ContentType, doc.FileSizeBytes, doc.UploadedAt));
    }

    [HttpDelete("documents/{id:int}")]
    public async Task<IActionResult> DeleteDocument(int id, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var doc = await db.Documents
            .Include(d => d.JobSeekerProfile)
            .FirstOrDefaultAsync(d => d.DocumentID == id && d.JobSeekerProfile.UserID == userId, ct);

        if (doc is null) return NotFound(new ApiErrorResponse("Document not found.", StatusCode: 404));

        if (await db.Applications.AnyAsync(a => a.CVDocumentID == id, ct))
            return Conflict(new ApiErrorResponse("This CV is attached to a submitted application and cannot be deleted.", StatusCode: 409));

        fileStorage.DeleteFile(doc.StoredFilePath);
        db.Documents.Remove(doc);
        await db.SaveChangesAsync(ct);

        await auditLog.LogAsync(userId, "DOCUMENT_DELETED", "Document", id.ToString(),
            $"Deleted document '{doc.OriginalFileName}'.", HttpContext.Connection.RemoteIpAddress?.ToString(), ct);

        return Ok(new { message = "Document deleted." });
    }

    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard(CancellationToken ct)
    {
        var userId = User.GetUserId();
        var user = await db.Users
            .AsNoTracking()
            .Include(u => u.JobSeekerProfile)!.ThenInclude(p => p!.Documents)
            .FirstOrDefaultAsync(u => u.UserID == userId, ct);

        if (user?.JobSeekerProfile is null)
            return NotFound(new ApiErrorResponse("Job seeker profile not found.", StatusCode: 404));

        var p = user.JobSeekerProfile;
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var available = await db.JobVacancies.CountAsync(
            v => v.VacancyStatus.StatusName == VacancyStatusNames.Published
                 && v.ApplicationDeadline >= today
                 && v.EmployerProfile.User.AccountStatus == AccountStatuses.Active, ct);

        var apps = await db.Applications
            .AsNoTracking()
            .Include(a => a.Vacancy).ThenInclude(v => v.EmployerProfile)
            .Include(a => a.Vacancy).ThenInclude(v => v.EmploymentType)
            .Include(a => a.ApplicationStatus)
            .Where(a => a.JobSeekerProfileID == p.JobSeekerProfileID)
            .OrderByDescending(a => a.AppliedAt)
            .ToListAsync(ct);

        var appliedIds = apps.Select(a => a.VacancyID).ToHashSet();

        var latestRaw = await db.JobVacancies
            .AsNoTracking()
            .Include(v => v.EmployerProfile).ThenInclude(e => e.User)
            .Include(v => v.Category).Include(v => v.EmploymentType).Include(v => v.VacancyStatus).Include(v => v.Applications)
            .Where(v => v.VacancyStatus.StatusName == VacancyStatusNames.Published
                        && v.ApplicationDeadline >= today
                        && v.EmployerProfile.User.AccountStatus == AccountStatuses.Active)
            .OrderByDescending(v => v.PostedAt)
            .Take(6)
            .ToListAsync(ct);

        var latestJobs = latestRaw.Select(v => new JobVacancyListDto(
            v.VacancyID, v.JobTitle, v.EmployerProfileID, v.EmployerProfile.OrganizationName,
            fileStorage.FindLogoPath(v.EmployerProfileID) != null ? $"/api/employer/logo/{v.EmployerProfileID}" : null,
            v.CategoryID, v.Category.CategoryName, v.EmploymentTypeID, v.EmploymentType.TypeName,
            v.VacancyStatusID, v.VacancyStatus.StatusName, v.VacancyStatus.StatusName,
            v.Location, v.NumberOfPositions, v.PostedAt, v.ApplicationDeadline, v.Applications.Count, appliedIds.Contains(v.VacancyID))).ToList();

        var recentApps = apps.Take(6).Select(a => new ApplicationSummaryDto(
            a.ApplicationID, a.VacancyID, a.Vacancy.JobTitle, a.Vacancy.EmployerProfile.OrganizationName,
            fileStorage.FindLogoPath(a.Vacancy.EmployerProfileID) != null ? $"/api/employer/logo/{a.Vacancy.EmployerProfileID}" : null,
            a.Vacancy.Location, a.Vacancy.EmploymentType.TypeName,
            user.FullName, user.Email, p.Address,
            a.ApplicationStatus.StatusName, a.AppliedAt, a.LastUpdatedAt, a.Vacancy.ApplicationDeadline,
            a.CVDocumentID.HasValue)).ToList();

        var hasCv = p.Documents.Any(d => d.DocumentType == DocumentTypes.CV);
        var isComplete = !string.IsNullOrWhiteSpace(user.PhoneNumber) && !string.IsNullOrWhiteSpace(p.Address);
        var byStatus = ApplicationStatusNames.All
            .Select(s => new ChartPointDto(s, apps.Count(a => a.ApplicationStatus.StatusName == s))).ToList();

        return Ok(new SeekerDashboardDto(
            available, apps.Count,
            apps.Count(a => a.ApplicationStatus.StatusName == ApplicationStatusNames.Submitted),
            apps.Count(a => a.ApplicationStatus.StatusName == ApplicationStatusNames.UnderReview),
            apps.Count(a => a.ApplicationStatus.StatusName == ApplicationStatusNames.Shortlisted),
            apps.Count(a => a.ApplicationStatus.StatusName == ApplicationStatusNames.Accepted),
            apps.Count(a => a.ApplicationStatus.StatusName == ApplicationStatusNames.Rejected),
            hasCv, isComplete, p.Documents.Count, byStatus, recentApps, latestJobs));
    }

    private static SeekerProfileDto MapProfile(User u, JobSeekerProfile p)
    {
        var isComplete = !string.IsNullOrWhiteSpace(u.PhoneNumber) && !string.IsNullOrWhiteSpace(p.Address);
        return new SeekerProfileDto(
            p.JobSeekerProfileID, u.UserID, u.FirstName, u.LastName, u.Email, u.PhoneNumber,
            p.DateOfBirth, p.Gender, p.Address, p.ProfessionalSummary, p.Education, p.ExperienceYears,
            isComplete,
            p.Documents.OrderByDescending(d => d.UploadedAt)
                .Select(d => new DocumentDto(d.DocumentID, d.DocumentType, d.OriginalFileName, d.ContentType, d.FileSizeBytes, d.UploadedAt)).ToList(),
            p.CreatedAt);
    }
}
