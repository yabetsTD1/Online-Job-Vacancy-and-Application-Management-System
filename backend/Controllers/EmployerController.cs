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
[Route("api/employer")]
public class EmployerController(
    JobConnectDbContext db,
    IFileStorageService fileStorage,
    IAuditLogService auditLog) : ControllerBase
{
    [HttpGet("profile")]
    [Authorize(Roles = RoleNames.Employer)]
    public async Task<IActionResult> GetProfile(CancellationToken ct)
    {
        var userId = User.GetUserId();
        var profile = await db.EmployerProfiles.AsNoTracking().Include(e => e.User)
            .FirstOrDefaultAsync(e => e.UserID == userId, ct);

        if (profile is null)
            return NotFound(new ApiErrorResponse("Employer profile not found.", StatusCode: 404));

        return Ok(MapProfile(profile));
    }

    [HttpPut("profile")]
    [Authorize(Roles = RoleNames.Employer)]
    public async Task<IActionResult> UpdateProfile([FromBody] UpdateEmployerProfileRequest request, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var profile = await db.EmployerProfiles.Include(e => e.User)
            .FirstOrDefaultAsync(e => e.UserID == userId, ct);

        if (profile is null)
            return NotFound(new ApiErrorResponse("Employer profile not found.", StatusCode: 404));

        profile.OrganizationName = request.OrganizationName.Trim();
        profile.Industry = request.Industry?.Trim();
        profile.OrganizationDescription = request.OrganizationDescription?.Trim();
        profile.WebsiteURL = request.WebsiteUrl?.Trim();
        profile.OrganizationPhone = request.OrganizationPhone?.Trim();
        profile.OrganizationAddress = request.OrganizationAddress?.Trim();

        if (!string.IsNullOrWhiteSpace(request.FirstName)) profile.User.FirstName = request.FirstName.Trim();
        if (!string.IsNullOrWhiteSpace(request.LastName)) profile.User.LastName = request.LastName.Trim();
        profile.User.UpdatedAt = DateTime.UtcNow;

        await db.SaveChangesAsync(ct);
        await auditLog.LogAsync(userId, "EMPLOYER_PROFILE_UPDATED", "EmployerProfile", profile.EmployerProfileID.ToString(),
            $"Updated organization profile '{profile.OrganizationName}'.",
            HttpContext.Connection.RemoteIpAddress?.ToString(), ct);

        return Ok(MapProfile(profile));
    }

    [HttpPost("logo")]
    [Authorize(Roles = RoleNames.Employer)]
    public async Task<IActionResult> UploadLogo(IFormFile file, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var profile = await db.EmployerProfiles.FirstOrDefaultAsync(e => e.UserID == userId, ct);
        if (profile is null) return NotFound(new ApiErrorResponse("Employer profile not found.", StatusCode: 404));

        await fileStorage.SaveLogoAsync(file, profile.EmployerProfileID, ct);
        return Ok(new { message = "Logo uploaded.", logoUrl = $"/api/employer/logo/{profile.EmployerProfileID}" });
    }

    [HttpGet("logo/{employerProfileId:int}")]
    [AllowAnonymous]
    public async Task<IActionResult> GetLogo(int employerProfileId, CancellationToken ct)
    {
        var path = fileStorage.FindLogoPath(employerProfileId);
        if (path is null || !fileStorage.FileExists(path)) return NotFound();

        var bytes = await fileStorage.ReadFileAsync(path, ct);
        var ext = Path.GetExtension(path).ToLowerInvariant();
        var contentType = ext switch
        {
            ".png" => "image/png",
            ".jpg" or ".jpeg" => "image/jpeg",
            ".webp" => "image/webp",
            _ => "application/octet-stream"
        };
        return File(bytes, contentType);
    }

    [HttpGet("jobs")]
    [Authorize(Roles = RoleNames.Employer)]
    public async Task<IActionResult> GetMyVacancies(
        [FromQuery] string? q,
        [FromQuery] string? status,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 20,
        CancellationToken ct = default)
    {
        var userId = User.GetUserId();
        var employer = await db.EmployerProfiles.AsNoTracking().FirstOrDefaultAsync(e => e.UserID == userId, ct);
        if (employer is null) return Ok(new PagedResult<JobVacancyListDto>([], 0, page, pageSize));

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var query = db.JobVacancies
            .AsNoTracking()
            .Include(v => v.Category)
            .Include(v => v.EmploymentType)
            .Include(v => v.VacancyStatus)
            .Include(v => v.Applications)
            .Where(v => v.EmployerProfileID == employer.EmployerProfileID
                        && v.VacancyStatus.StatusName != VacancyStatusNames.Removed);

        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLower();
            query = query.Where(v => v.JobTitle.ToLower().Contains(term) || v.Location.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(status))
        {
            var st = status.Trim();
            if (st == VacancyStatusNames.Closed)
                query = query.Where(v => v.VacancyStatus.StatusName == VacancyStatusNames.Closed
                                         || (v.VacancyStatus.StatusName == VacancyStatusNames.Published && v.ApplicationDeadline < today));
            else if (st == VacancyStatusNames.Published)
                query = query.Where(v => v.VacancyStatus.StatusName == VacancyStatusNames.Published && v.ApplicationDeadline >= today);
            else
                query = query.Where(v => v.VacancyStatus.StatusName == st);
        }

        var total = await query.CountAsync(ct);
        var list = await query.OrderByDescending(v => v.PostedAt).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        var logoUrl = fileStorage.FindLogoPath(employer.EmployerProfileID) != null ? $"/api/employer/logo/{employer.EmployerProfileID}" : null;

        var items = list.Select(v => new JobVacancyListDto(
            v.VacancyID, v.JobTitle, employer.EmployerProfileID, employer.OrganizationName, logoUrl,
            v.CategoryID, v.Category.CategoryName, v.EmploymentTypeID, v.EmploymentType.TypeName,
            v.VacancyStatusID, v.VacancyStatus.StatusName,
            v.VacancyStatus.StatusName == VacancyStatusNames.Published && v.IsExpired ? VacancyStatusNames.Closed : v.VacancyStatus.StatusName,
            v.Location, v.NumberOfPositions, v.PostedAt, v.ApplicationDeadline, v.Applications.Count, false)).ToList();

        return Ok(new PagedResult<JobVacancyListDto>(items, total, page, pageSize));
    }

    [HttpGet("dashboard")]
    [Authorize(Roles = RoleNames.Employer)]
    public async Task<IActionResult> GetDashboard(CancellationToken ct)
    {
        var userId = User.GetUserId();
        var employer = await db.EmployerProfiles.AsNoTracking().FirstOrDefaultAsync(e => e.UserID == userId, ct);
        if (employer is null) return NotFound(new ApiErrorResponse("Employer profile not found.", StatusCode: 404));

        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var vacancies = await db.JobVacancies
            .AsNoTracking()
            .Include(v => v.Category).Include(v => v.EmploymentType).Include(v => v.VacancyStatus).Include(v => v.Applications)
            .Where(v => v.EmployerProfileID == employer.EmployerProfileID && v.VacancyStatus.StatusName != VacancyStatusNames.Removed)
            .ToListAsync(ct);

        var apps = await db.Applications
            .AsNoTracking()
            .Include(a => a.Vacancy).ThenInclude(v => v.EmploymentType)
            .Include(a => a.ApplicationStatus)
            .Include(a => a.JobSeekerProfile).ThenInclude(s => s.User)
            .Where(a => a.Vacancy.EmployerProfileID == employer.EmployerProfileID)
            .OrderByDescending(a => a.AppliedAt)
            .ToListAsync(ct);

        var published = vacancies.Count(v => v.VacancyStatus.StatusName == VacancyStatusNames.Published && v.ApplicationDeadline >= today);
        var draft = vacancies.Count(v => v.VacancyStatus.StatusName == VacancyStatusNames.Draft);
        var closed = vacancies.Count(v => v.VacancyStatus.StatusName == VacancyStatusNames.Closed
                                          || (v.VacancyStatus.StatusName == VacancyStatusNames.Published && v.ApplicationDeadline < today));

        var byStatus = ApplicationStatusNames.All
            .Select(s => new ChartPointDto(s, apps.Count(a => a.ApplicationStatus.StatusName == s))).ToList();

        var perVacancy = vacancies
            .OrderByDescending(v => v.Applications.Count).Take(6)
            .Select(v => new ChartPointDto(v.JobTitle.Length > 24 ? v.JobTitle[..24] + "…" : v.JobTitle, v.Applications.Count)).ToList();

        var logoUrl = fileStorage.FindLogoPath(employer.EmployerProfileID) != null ? $"/api/employer/logo/{employer.EmployerProfileID}" : null;

        var recentApps = apps.Take(6).Select(a => new ApplicationSummaryDto(
            a.ApplicationID, a.VacancyID, a.Vacancy.JobTitle, employer.OrganizationName, logoUrl,
            a.Vacancy.Location, a.Vacancy.EmploymentType.TypeName,
            a.JobSeekerProfile.User.FullName, a.JobSeekerProfile.User.Email, a.JobSeekerProfile.Address,
            a.ApplicationStatus.StatusName, a.AppliedAt, a.LastUpdatedAt, a.Vacancy.ApplicationDeadline,
            a.CVDocumentID.HasValue)).ToList();

        var recentVacs = vacancies.OrderByDescending(v => v.PostedAt).Take(5).Select(v => new JobVacancyListDto(
            v.VacancyID, v.JobTitle, employer.EmployerProfileID, employer.OrganizationName, logoUrl,
            v.CategoryID, v.Category.CategoryName, v.EmploymentTypeID, v.EmploymentType.TypeName,
            v.VacancyStatusID, v.VacancyStatus.StatusName,
            v.VacancyStatus.StatusName == VacancyStatusNames.Published && v.IsExpired ? VacancyStatusNames.Closed : v.VacancyStatus.StatusName,
            v.Location, v.NumberOfPositions, v.PostedAt, v.ApplicationDeadline, v.Applications.Count, false)).ToList();

        return Ok(new EmployerDashboardDto(
            vacancies.Count, published, draft, closed,
            apps.Count,
            apps.Count(a => a.ApplicationStatus.StatusName is ApplicationStatusNames.Submitted or ApplicationStatusNames.UnderReview),
            apps.Count(a => a.ApplicationStatus.StatusName == ApplicationStatusNames.Shortlisted),
            apps.Count(a => a.ApplicationStatus.StatusName == ApplicationStatusNames.Accepted),
            apps.Count(a => a.ApplicationStatus.StatusName == ApplicationStatusNames.Rejected),
            byStatus, perVacancy, recentApps, recentVacs));
    }

    private EmployerProfileDto MapProfile(EmployerProfile e) =>
        new(e.EmployerProfileID, e.UserID, e.User.FirstName, e.User.LastName, e.User.Email,
            e.OrganizationName, e.Industry, e.OrganizationDescription, e.WebsiteURL,
            e.OrganizationPhone, e.OrganizationAddress,
            fileStorage.FindLogoPath(e.EmployerProfileID) != null ? $"/api/employer/logo/{e.EmployerProfileID}" : null,
            e.CreatedAt);
}
