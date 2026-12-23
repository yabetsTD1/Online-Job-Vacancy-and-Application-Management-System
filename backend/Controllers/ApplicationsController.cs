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
[Route("api")]
public class ApplicationsController(
    JobConnectDbContext db,
    IAuditLogService auditLog,
    IFileStorageService fileStorage) : ControllerBase
{
    [HttpPost("jobs/{id:int}/apply")]
    [Authorize(Roles = RoleNames.JobSeeker)]
    public async Task<IActionResult> Apply(int id, [FromBody] SubmitApplicationRequest request, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var user = await db.Users
            .Include(u => u.JobSeekerProfile)!.ThenInclude(p => p!.Documents)
            .FirstOrDefaultAsync(u => u.UserID == userId, ct);

        if (user?.JobSeekerProfile is null)
            return BadRequest(new ApiErrorResponse("Job seeker profile not found.", StatusCode: 400));

        var seeker = user.JobSeekerProfile;
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var vacancy = await db.JobVacancies
            .Include(v => v.EmployerProfile).ThenInclude(e => e.User)
            .Include(v => v.VacancyStatus)
            .FirstOrDefaultAsync(v => v.VacancyID == id, ct);

        if (vacancy is null || vacancy.VacancyStatus.StatusName == VacancyStatusNames.Removed)
            return NotFound(new ApiErrorResponse("Job vacancy not found.", StatusCode: 404));

        if (vacancy.VacancyStatus.StatusName != VacancyStatusNames.Published || vacancy.EmployerProfile.User.AccountStatus != AccountStatuses.Active)
            return BadRequest(new ApiErrorResponse("This vacancy is not accepting applications.", StatusCode: 400));

        if (vacancy.ApplicationDeadline < today)
            return BadRequest(new ApiErrorResponse("The application deadline for this vacancy has passed.", StatusCode: 400));

        if (string.IsNullOrWhiteSpace(user.PhoneNumber) || string.IsNullOrWhiteSpace(seeker.Address))
            return BadRequest(new ApiErrorResponse("Please complete your phone number and address in Account Settings before applying.", StatusCode: 400));

        // Note #2: Validate CVDocumentID belongs to the same job seeker
        Document? cvDoc;
        if (request.CvDocumentId.HasValue)
        {
            cvDoc = seeker.Documents.FirstOrDefault(d => d.DocumentID == request.CvDocumentId.Value && d.DocumentType == DocumentTypes.CV);
            if (cvDoc is null)
                return BadRequest(new ApiErrorResponse("Selected CV document does not belong to your account.", StatusCode: 400));
        }
        else
        {
            cvDoc = seeker.Documents.OrderByDescending(d => d.UploadedAt).FirstOrDefault(d => d.DocumentType == DocumentTypes.CV);
        }

        if (cvDoc is null)
            return BadRequest(new ApiErrorResponse("Please upload your CV document before applying.", StatusCode: 400));

        if (await db.Applications.AnyAsync(a => a.VacancyID == id && a.JobSeekerProfileID == seeker.JobSeekerProfileID, ct))
            return Conflict(new ApiErrorResponse("You have already applied for this vacancy.", StatusCode: 409));

        var submittedStatus = await db.ApplicationStatuses.FirstAsync(s => s.StatusName == ApplicationStatusNames.Submitted, ct);

        await using var tx = await db.Database.BeginTransactionAsync(ct);
        try
        {
            var app = new Application
            {
                VacancyID = id,
                JobSeekerProfileID = seeker.JobSeekerProfileID,
                ApplicationStatusID = submittedStatus.ApplicationStatusID,
                CVDocumentID = cvDoc.DocumentID,
                CoverLetter = request.CoverLetter?.Trim(),
                AppliedAt = DateTime.UtcNow
            };
            db.Applications.Add(app);
            await db.SaveChangesAsync(ct);

            db.ApplicationStatusHistory.Add(new ApplicationStatusHistory
            {
                ApplicationID = app.ApplicationID,
                ApplicationStatusID = submittedStatus.ApplicationStatusID,
                ChangedByUserID = userId,
                Remarks = "Application submitted by job seeker.",
                ChangedAt = DateTime.UtcNow
            });

            await db.SaveChangesAsync(ct);
            await auditLog.LogAsync(userId, "APPLICATION_SUBMITTED", "Application", app.ApplicationID.ToString(),
                $"{user.FullName} applied for '{vacancy.JobTitle}'.",
                HttpContext.Connection.RemoteIpAddress?.ToString(), ct);
            await tx.CommitAsync(ct);

            return StatusCode(StatusCodes.Status201Created, new
            {
                applicationId = app.ApplicationID,
                status = submittedStatus.StatusName,
                appliedAt = app.AppliedAt,
                message = "Application submitted successfully."
            });
        }
        catch (DbUpdateException)
        {
            await tx.RollbackAsync(ct);
            return Conflict(new ApiErrorResponse("You have already applied for this vacancy.", StatusCode: 409));
        }
    }

    [HttpGet("seeker/applications")]
    [Authorize(Roles = RoleNames.JobSeeker)]
    public async Task<IActionResult> GetSeekerApplications([FromQuery] string? status, [FromQuery] int page = 1, [FromQuery] int pageSize = 15, CancellationToken ct = default)
    {
        var userId = User.GetUserId();
        var profile = await db.JobSeekerProfiles.AsNoTracking().FirstOrDefaultAsync(p => p.UserID == userId, ct);
        if (profile is null) return Ok(new PagedResult<ApplicationSummaryDto>([], 0, page, pageSize));

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = db.Applications
            .AsNoTracking()
            .Include(a => a.Vacancy).ThenInclude(v => v.EmployerProfile)
            .Include(a => a.Vacancy).ThenInclude(v => v.EmploymentType)
            .Include(a => a.ApplicationStatus)
            .Include(a => a.JobSeekerProfile).ThenInclude(s => s.User)
            .Where(a => a.JobSeekerProfileID == profile.JobSeekerProfileID);

        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(a => a.ApplicationStatus.StatusName == status.Trim());

        var total = await query.CountAsync(ct);
        var list = await query.OrderByDescending(a => a.AppliedAt).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);

        return Ok(new PagedResult<ApplicationSummaryDto>(list.Select(MapSummary).ToList(), total, page, pageSize));
    }

    [HttpGet("seeker/applications/{id:int}")]
    [Authorize(Roles = RoleNames.JobSeeker)]
    public async Task<IActionResult> GetSeekerApplicationDetail(int id, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var app = await LoadDetailAsync(id, ct);
        if (app is null) return NotFound(new ApiErrorResponse("Application not found.", StatusCode: 404));
        if (app.JobSeekerProfile.UserID != userId)
            return StatusCode(StatusCodes.Status403Forbidden, new ApiErrorResponse("Access denied.", StatusCode: 403));

        return Ok(MapDetail(app));
    }

    [HttpGet("employer/applications")]
    [Authorize(Roles = RoleNames.Employer)]
    public async Task<IActionResult> GetEmployerApplications([FromQuery] int? vacancyId, [FromQuery] string? status, [FromQuery] string? q, [FromQuery] int page = 1, [FromQuery] int pageSize = 15, CancellationToken ct = default)
    {
        var userId = User.GetUserId();
        var employer = await db.EmployerProfiles.AsNoTracking().FirstOrDefaultAsync(e => e.UserID == userId, ct);
        if (employer is null) return Ok(new PagedResult<ApplicationSummaryDto>([], 0, page, pageSize));

        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = db.Applications
            .AsNoTracking()
            .Include(a => a.Vacancy).ThenInclude(v => v.EmployerProfile)
            .Include(a => a.Vacancy).ThenInclude(v => v.EmploymentType)
            .Include(a => a.ApplicationStatus)
            .Include(a => a.JobSeekerProfile).ThenInclude(s => s.User)
            .Where(a => a.Vacancy.EmployerProfileID == employer.EmployerProfileID);

        if (vacancyId.HasValue && vacancyId.Value > 0)
            query = query.Where(a => a.VacancyID == vacancyId.Value);

        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(a => a.ApplicationStatus.StatusName == status.Trim());

        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLower();
            query = query.Where(a =>
                a.JobSeekerProfile.User.FirstName.ToLower().Contains(term)
                || a.JobSeekerProfile.User.LastName.ToLower().Contains(term)
                || a.JobSeekerProfile.User.Email.ToLower().Contains(term)
                || a.Vacancy.JobTitle.ToLower().Contains(term));
        }

        var total = await query.CountAsync(ct);
        var list = await query.OrderByDescending(a => a.AppliedAt).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);

        return Ok(new PagedResult<ApplicationSummaryDto>(list.Select(MapSummary).ToList(), total, page, pageSize));
    }

    [HttpGet("employer/applications/{id:int}")]
    [Authorize(Roles = RoleNames.Employer)]
    public async Task<IActionResult> GetEmployerApplicationDetail(int id, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var app = await LoadDetailAsync(id, ct);
        if (app is null) return NotFound(new ApiErrorResponse("Application not found.", StatusCode: 404));
        if (app.Vacancy.EmployerProfile.UserID != userId)
            return StatusCode(StatusCodes.Status403Forbidden, new ApiErrorResponse("Access denied.", StatusCode: 403));

        return Ok(MapDetail(app));
    }

    [HttpPatch("employer/applications/{id:int}/status")]
    [Authorize(Roles = RoleNames.Employer)]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] UpdateApplicationStatusRequest request, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var newStatusName = request.Status?.Trim();
        if (newStatusName is null || !ApplicationStatusNames.EmployerDecisions.Contains(newStatusName))
            return BadRequest(new ApiErrorResponse(
                $"Invalid status. Allowed: {string.Join(", ", ApplicationStatusNames.EmployerDecisions)}.", StatusCode: 400));

        var app = await db.Applications
            .Include(a => a.Vacancy).ThenInclude(v => v.EmployerProfile)
            .Include(a => a.ApplicationStatus)
            .Include(a => a.JobSeekerProfile).ThenInclude(s => s.User)
            .FirstOrDefaultAsync(a => a.ApplicationID == id, ct);

        if (app is null) return NotFound(new ApiErrorResponse("Application not found.", StatusCode: 404));
        if (app.Vacancy.EmployerProfile.UserID != userId)
            return StatusCode(StatusCodes.Status403Forbidden, new ApiErrorResponse("Access denied.", StatusCode: 403));

        var target = await db.ApplicationStatuses.FirstAsync(s => s.StatusName == newStatusName, ct);
        var prevName = app.ApplicationStatus.StatusName;

        // Note #4: update status and insert history in the same transaction
        await using var tx = await db.Database.BeginTransactionAsync(ct);
        app.ApplicationStatusID = target.ApplicationStatusID;
        app.LastUpdatedAt = DateTime.UtcNow;

        db.ApplicationStatusHistory.Add(new ApplicationStatusHistory
        {
            ApplicationID = app.ApplicationID,
            ApplicationStatusID = target.ApplicationStatusID,
            ChangedByUserID = userId,
            Remarks = string.IsNullOrWhiteSpace(request.Remarks) ? $"Status updated from {prevName} to {newStatusName}." : request.Remarks.Trim(),
            ChangedAt = DateTime.UtcNow
        });

        await db.SaveChangesAsync(ct);
        await auditLog.LogAsync(userId, "APPLICATION_STATUS_UPDATED", "Application", app.ApplicationID.ToString(),
            $"Updated application #{app.ApplicationID} ({app.JobSeekerProfile.User.FullName}) from {prevName} to {newStatusName}.",
            HttpContext.Connection.RemoteIpAddress?.ToString(), ct);
        await tx.CommitAsync(ct);

        return Ok(new { applicationId = app.ApplicationID, status = newStatusName, updatedAt = app.LastUpdatedAt });
    }

    private Task<Application?> LoadDetailAsync(int id, CancellationToken ct) =>
        db.Applications
            .AsNoTracking()
            .Include(a => a.Vacancy).ThenInclude(v => v.EmployerProfile)
            .Include(a => a.Vacancy).ThenInclude(v => v.Category)
            .Include(a => a.Vacancy).ThenInclude(v => v.EmploymentType)
            .Include(a => a.ApplicationStatus)
            .Include(a => a.CVDocument)
            .Include(a => a.JobSeekerProfile).ThenInclude(s => s.User)
            .Include(a => a.StatusHistory).ThenInclude(h => h.ApplicationStatus)
            .Include(a => a.StatusHistory).ThenInclude(h => h.ChangedByUser)
            .FirstOrDefaultAsync(a => a.ApplicationID == id, ct);

    private ApplicationSummaryDto MapSummary(Application a) =>
        new(a.ApplicationID, a.VacancyID, a.Vacancy.JobTitle, a.Vacancy.EmployerProfile.OrganizationName,
            fileStorage.FindLogoPath(a.Vacancy.EmployerProfileID) != null ? $"/api/employer/logo/{a.Vacancy.EmployerProfileID}" : null,
            a.Vacancy.Location, a.Vacancy.EmploymentType.TypeName,
            a.JobSeekerProfile.User.FullName, a.JobSeekerProfile.User.Email, a.JobSeekerProfile.Address,
            a.ApplicationStatus.StatusName, a.AppliedAt, a.LastUpdatedAt, a.Vacancy.ApplicationDeadline,
            a.CVDocumentID.HasValue);

    private ApplicationDetailDto MapDetail(Application a)
    {
        var s = a.JobSeekerProfile;
        var u = s.User;
        var logoUrl = fileStorage.FindLogoPath(a.Vacancy.EmployerProfileID) != null
            ? $"/api/employer/logo/{a.Vacancy.EmployerProfileID}"
            : null;

        DocumentDto? cvDto = a.CVDocument is null ? null : new DocumentDto(
            a.CVDocument.DocumentID, a.CVDocument.DocumentType, a.CVDocument.OriginalFileName,
            a.CVDocument.ContentType, a.CVDocument.FileSizeBytes, a.CVDocument.UploadedAt);

        return new ApplicationDetailDto(
            a.ApplicationID, a.VacancyID, a.Vacancy.JobTitle, a.Vacancy.Category.CategoryName,
            a.Vacancy.Location, a.Vacancy.EmploymentType.TypeName, a.Vacancy.ApplicationDeadline,
            a.Vacancy.EmployerProfile.OrganizationName, logoUrl, a.CoverLetter,
            a.ApplicationStatus.StatusName, a.AppliedAt, a.LastUpdatedAt,
            new ApplicantSnapshotDto(u.UserID, s.JobSeekerProfileID, u.FullName, u.Email, u.PhoneNumber,
                s.DateOfBirth, s.Gender, s.Address, s.Education, s.ExperienceYears, s.ProfessionalSummary),
            cvDto,
            a.StatusHistory.OrderByDescending(h => h.ChangedAt).Select(h => new StatusHistoryDto(
                h.HistoryID, h.ApplicationStatus.StatusName, h.ChangedByUser.FullName, h.Remarks, h.ChangedAt)).ToList());
    }
}
