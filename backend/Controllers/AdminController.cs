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
[Route("api/admin")]
[Authorize(Roles = RoleNames.Administrator)]
public class AdminController(
    JobConnectDbContext db,
    IAuditLogService auditLog,
    IFileStorageService fileStorage) : ControllerBase
{
    [HttpGet("dashboard")]
    public async Task<IActionResult> GetDashboard(CancellationToken ct)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var now = DateTime.UtcNow;

        var users = await db.Users.AsNoTracking()
            .Include(u => u.UserRoles).ThenInclude(ur => ur.Role)
            .Include(u => u.EmployerProfile)
            .Include(u => u.JobSeekerProfile)
            .ToListAsync(ct);

        var vacancies = await db.JobVacancies.AsNoTracking()
            .Include(v => v.VacancyStatus)
            .ToListAsync(ct);

        var apps = await db.Applications.AsNoTracking()
            .Include(a => a.ApplicationStatus)
            .ToListAsync(ct);

        var activeVacs = vacancies.Count(v => v.VacancyStatus.StatusName == VacancyStatusNames.Published && v.ApplicationDeadline >= today);
        var closedVacs = vacancies.Count(v => v.VacancyStatus.StatusName == VacancyStatusNames.Closed
                                              || (v.VacancyStatus.StatusName == VacancyStatusNames.Published && v.ApplicationDeadline < today));
        var draftVacs = vacancies.Count(v => v.VacancyStatus.StatusName == VacancyStatusNames.Draft);
        var removedVacs = vacancies.Count(v => v.VacancyStatus.StatusName == VacancyStatusNames.Removed);

        var byStatus = ApplicationStatusNames.All
            .Select(s => new ChartPointDto(s, apps.Count(a => a.ApplicationStatus.StatusName == s))).ToList();

        var trend = Enumerable.Range(0, 6).Select(offset =>
        {
            var start = new DateTime(now.Year, now.Month, 1, 0, 0, 0, DateTimeKind.Utc).AddMonths(-(5 - offset));
            var end = start.AddMonths(1);
            var slice = apps.Where(a => a.AppliedAt >= start && a.AppliedAt < end).ToList();
            return new ApplicationTrendDto(
                start.ToString("MMM yyyy"),
                slice.Count,
                slice.Count(a => a.ApplicationStatus.StatusName == ApplicationStatusNames.Shortlisted),
                slice.Count(a => a.ApplicationStatus.StatusName == ApplicationStatusNames.Accepted));
        }).ToList();

        var recentUsers = users.OrderByDescending(u => u.CreatedAt).Take(6).Select(u => new AdminUserListDto(
            u.UserID, u.Email, u.FirstName, u.LastName, u.FullName,
            u.UserRoles.Select(r => r.Role.RoleName).FirstOrDefault() ?? RoleNames.JobSeeker,
            u.PhoneNumber, u.AccountStatus, u.CreatedAt, u.EmployerProfile?.OrganizationName,
            u.EmployerProfile != null ? vacancies.Count(v => v.EmployerProfileID == u.EmployerProfile.EmployerProfileID) : 0,
            u.JobSeekerProfile != null ? apps.Count(a => a.JobSeekerProfileID == u.JobSeekerProfile.JobSeekerProfileID) : 0)).ToList();

        var recentLogs = await db.AuditLogs.AsNoTracking()
            .Include(l => l.User!).ThenInclude(u => u.UserRoles).ThenInclude(ur => ur.Role)
            .OrderByDescending(l => l.CreatedAt).Take(10)
            .Select(l => new AuditLogDto(
                l.AuditLogID, l.UserID,
                l.User != null ? l.User.FirstName + " " + l.User.LastName : "System",
                l.User != null ? l.User.UserRoles.Select(ur => ur.Role.RoleName).FirstOrDefault() : null,
                l.ActionType, l.EntityName, l.EntityID, l.ActionDetails, l.IPAddress, l.CreatedAt))
            .ToListAsync(ct);

        return Ok(new AdminDashboardDto(
            users.Count,
            users.Count(u => u.UserRoles.Any(r => r.Role.RoleName == RoleNames.JobSeeker)),
            users.Count(u => u.UserRoles.Any(r => r.Role.RoleName == RoleNames.Employer)),
            users.Count(u => u.AccountStatus == AccountStatuses.Active),
            users.Count(u => u.AccountStatus == AccountStatuses.Disabled),
            vacancies.Count, activeVacs, closedVacs, draftVacs, removedVacs, apps.Count,
            byStatus, trend, recentUsers, recentLogs));
    }

    [HttpGet("users")]
    public async Task<IActionResult> GetUsers([FromQuery] string? q, [FromQuery] string? role, [FromQuery] string? accountStatus, [FromQuery] int page = 1, [FromQuery] int pageSize = 10, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = db.Users.AsNoTracking()
            .Include(u => u.UserRoles).ThenInclude(ur => ur.Role)
            .Include(u => u.EmployerProfile).ThenInclude(e => e!.JobVacancies)
            .Include(u => u.JobSeekerProfile).ThenInclude(s => s!.Applications)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLower();
            query = query.Where(u =>
                u.FirstName.ToLower().Contains(term)
                || u.LastName.ToLower().Contains(term)
                || u.Email.ToLower().Contains(term)
                || (u.EmployerProfile != null && u.EmployerProfile.OrganizationName.ToLower().Contains(term)));
        }

        if (!string.IsNullOrWhiteSpace(role))
            query = query.Where(u => u.UserRoles.Any(ur => ur.Role.RoleName == role.Trim()));

        if (!string.IsNullOrWhiteSpace(accountStatus))
            query = query.Where(u => u.AccountStatus == accountStatus.Trim());

        var total = await query.CountAsync(ct);
        var list = await query.OrderByDescending(u => u.CreatedAt).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);

        var items = list.Select(u => new AdminUserListDto(
            u.UserID, u.Email, u.FirstName, u.LastName, u.FullName,
            u.UserRoles.Select(r => r.Role.RoleName).FirstOrDefault() ?? RoleNames.JobSeeker,
            u.PhoneNumber, u.AccountStatus, u.CreatedAt, u.EmployerProfile?.OrganizationName,
            u.EmployerProfile?.JobVacancies.Count ?? 0,
            u.JobSeekerProfile?.Applications.Count ?? 0)).ToList();

        return Ok(new PagedResult<AdminUserListDto>(items, total, page, pageSize));
    }

    [HttpGet("users/{id:int}")]
    public async Task<IActionResult> GetUserById(int id, CancellationToken ct)
    {
        var u = await db.Users.AsNoTracking()
            .Include(x => x.UserRoles).ThenInclude(ur => ur.Role)
            .Include(x => x.EmployerProfile).ThenInclude(e => e!.JobVacancies)
            .Include(x => x.JobSeekerProfile).ThenInclude(s => s!.Applications)
            .FirstOrDefaultAsync(x => x.UserID == id, ct);

        if (u is null) return NotFound(new ApiErrorResponse("User not found.", StatusCode: 404));

        var roleName = u.UserRoles.Select(r => r.Role.RoleName).FirstOrDefault() ?? RoleNames.JobSeeker;
        var logs = await db.AuditLogs.AsNoTracking()
            .Where(l => l.UserID == id)
            .OrderByDescending(l => l.CreatedAt).Take(15)
            .Select(l => new AuditLogDto(l.AuditLogID, l.UserID, u.FullName, roleName, l.ActionType, l.EntityName, l.EntityID, l.ActionDetails, l.IPAddress, l.CreatedAt))
            .ToListAsync(ct);

        EmployerProfileDto? emp = u.EmployerProfile is null ? null : new EmployerProfileDto(
            u.EmployerProfile.EmployerProfileID, u.UserID, u.FirstName, u.LastName, u.Email,
            u.EmployerProfile.OrganizationName, u.EmployerProfile.Industry, u.EmployerProfile.OrganizationDescription,
            u.EmployerProfile.WebsiteURL, u.EmployerProfile.OrganizationPhone, u.EmployerProfile.OrganizationAddress,
            fileStorage.FindLogoPath(u.EmployerProfile.EmployerProfileID) != null ? $"/api/employer/logo/{u.EmployerProfile.EmployerProfileID}" : null,
            u.EmployerProfile.CreatedAt);

        return Ok(new AdminUserDetailDto(u.UserID, u.Email, u.FirstName, u.LastName, u.FullName, roleName,
            u.PhoneNumber, u.AccountStatus, u.CreatedAt, u.UpdatedAt, emp,
            u.EmployerProfile?.JobVacancies.Count ?? 0,
            u.JobSeekerProfile?.Applications.Count ?? 0, logs));
    }

    [HttpPatch("users/{id:int}/status")]
    public async Task<IActionResult> UpdateUserStatus(int id, [FromBody] UpdateUserAccountStatusRequest request, CancellationToken ct)
    {
        var adminId = User.GetUserId();
        var nextStatus = request.AccountStatus?.Trim();
        if (nextStatus is null || !AccountStatuses.All.Contains(nextStatus))
            return BadRequest(new ApiErrorResponse($"Invalid AccountStatus. Allowed: {string.Join(", ", AccountStatuses.All)}.", StatusCode: 400));

        if (id == adminId && nextStatus != AccountStatuses.Active)
            return BadRequest(new ApiErrorResponse("You cannot disable your own administrator account.", StatusCode: 400));

        var user = await db.Users.FindAsync([id], ct);
        if (user is null) return NotFound(new ApiErrorResponse("User not found.", StatusCode: 404));

        user.AccountStatus = nextStatus;
        user.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);

        await auditLog.LogAsync(adminId,
            nextStatus == AccountStatuses.Active ? "USER_ENABLED" : "USER_DISABLED",
            "User", user.UserID.ToString(),
            $"Set account status for '{user.Email}' to '{nextStatus}'.",
            HttpContext.Connection.RemoteIpAddress?.ToString(), ct);

        return Ok(new { userId = user.UserID, accountStatus = user.AccountStatus });
    }

    [HttpGet("jobs")]
    public async Task<IActionResult> GetAllJobs([FromQuery] string? q, [FromQuery] string? status, [FromQuery] int page = 1, [FromQuery] int pageSize = 10, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var query = db.JobVacancies.AsNoTracking()
            .Include(v => v.EmployerProfile).Include(v => v.Category).Include(v => v.EmploymentType).Include(v => v.VacancyStatus).Include(v => v.Applications)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLower();
            query = query.Where(v => v.JobTitle.ToLower().Contains(term) || v.EmployerProfile.OrganizationName.ToLower().Contains(term) || v.Location.ToLower().Contains(term));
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

        var items = list.Select(v => new JobVacancyListDto(
            v.VacancyID, v.JobTitle, v.EmployerProfileID, v.EmployerProfile.OrganizationName,
            fileStorage.FindLogoPath(v.EmployerProfileID) != null ? $"/api/employer/logo/{v.EmployerProfileID}" : null,
            v.CategoryID, v.Category.CategoryName, v.EmploymentTypeID, v.EmploymentType.TypeName,
            v.VacancyStatusID, v.VacancyStatus.StatusName,
            v.VacancyStatus.StatusName == VacancyStatusNames.Published && v.IsExpired ? VacancyStatusNames.Closed : v.VacancyStatus.StatusName,
            v.Location, v.NumberOfPositions, v.PostedAt, v.ApplicationDeadline, v.Applications.Count, false)).ToList();

        return Ok(new PagedResult<JobVacancyListDto>(items, total, page, pageSize));
    }

    [HttpDelete("jobs/{id:int}")]
    public async Task<IActionResult> RemoveJob(int id, [FromBody] RemoveVacancyRequest? request, CancellationToken ct)
    {
        var adminId = User.GetUserId();
        var v = await db.JobVacancies.FindAsync([id], ct);
        if (v is null) return NotFound(new ApiErrorResponse("Job vacancy not found.", StatusCode: 404));

        var removed = await db.VacancyStatuses.FirstAsync(s => s.StatusName == VacancyStatusNames.Removed, ct);
        v.VacancyStatusID = removed.VacancyStatusID;
        v.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);

        await auditLog.LogAsync(adminId, "VACANCY_REMOVED_BY_ADMIN", "JobVacancy", v.VacancyID.ToString(),
            $"Removed vacancy '{v.JobTitle}'. Reason: {request?.Reason ?? "Moderation"}",
            HttpContext.Connection.RemoteIpAddress?.ToString(), ct);

        return Ok(new { vacancyId = v.VacancyID, status = VacancyStatusNames.Removed });
    }

    [HttpGet("applications")]
    public async Task<IActionResult> GetAllApplications([FromQuery] string? q, [FromQuery] string? status, [FromQuery] int page = 1, [FromQuery] int pageSize = 15, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = db.Applications.AsNoTracking()
            .Include(a => a.Vacancy).ThenInclude(v => v.EmployerProfile)
            .Include(a => a.Vacancy).ThenInclude(v => v.EmploymentType)
            .Include(a => a.ApplicationStatus)
            .Include(a => a.JobSeekerProfile).ThenInclude(s => s.User)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLower();
            query = query.Where(a => a.Vacancy.JobTitle.ToLower().Contains(term)
                                     || a.Vacancy.EmployerProfile.OrganizationName.ToLower().Contains(term)
                                     || a.JobSeekerProfile.User.FirstName.ToLower().Contains(term)
                                     || a.JobSeekerProfile.User.LastName.ToLower().Contains(term));
        }
        if (!string.IsNullOrWhiteSpace(status))
            query = query.Where(a => a.ApplicationStatus.StatusName == status.Trim());

        var total = await query.CountAsync(ct);
        var list = await query.OrderByDescending(a => a.AppliedAt).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);

        var items = list.Select(a => new ApplicationSummaryDto(
            a.ApplicationID, a.VacancyID, a.Vacancy.JobTitle, a.Vacancy.EmployerProfile.OrganizationName,
            fileStorage.FindLogoPath(a.Vacancy.EmployerProfileID) != null ? $"/api/employer/logo/{a.Vacancy.EmployerProfileID}" : null,
            a.Vacancy.Location, a.Vacancy.EmploymentType.TypeName,
            a.JobSeekerProfile.User.FullName, a.JobSeekerProfile.User.Email, a.JobSeekerProfile.Address,
            a.ApplicationStatus.StatusName, a.AppliedAt, a.LastUpdatedAt, a.Vacancy.ApplicationDeadline,
            a.CVDocumentID.HasValue)).ToList();

        return Ok(new PagedResult<ApplicationSummaryDto>(items, total, page, pageSize));
    }

    [HttpGet("activity-logs")]
    public async Task<IActionResult> GetAuditLogs([FromQuery] string? q, [FromQuery] int page = 1, [FromQuery] int pageSize = 20, CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);

        var query = db.AuditLogs.AsNoTracking()
            .Include(l => l.User!).ThenInclude(u => u.UserRoles).ThenInclude(ur => ur.Role)
            .AsQueryable();

        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLower();
            query = query.Where(l =>
                l.ActionType.ToLower().Contains(term)
                || (l.EntityName != null && l.EntityName.ToLower().Contains(term))
                || (l.ActionDetails != null && l.ActionDetails.ToLower().Contains(term)));
        }

        var total = await query.CountAsync(ct);
        var items = await query.OrderByDescending(l => l.CreatedAt).Skip((page - 1) * pageSize).Take(pageSize)
            .Select(l => new AuditLogDto(
                l.AuditLogID, l.UserID,
                l.User != null ? l.User.FirstName + " " + l.User.LastName : "System",
                l.User != null ? l.User.UserRoles.Select(ur => ur.Role.RoleName).FirstOrDefault() : null,
                l.ActionType, l.EntityName, l.EntityID, l.ActionDetails, l.IPAddress, l.CreatedAt))
            .ToListAsync(ct);

        return Ok(new PagedResult<AuditLogDto>(items, total, page, pageSize));
    }
}
