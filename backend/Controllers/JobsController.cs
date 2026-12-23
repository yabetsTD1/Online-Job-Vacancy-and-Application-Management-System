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
[Route("api/jobs")]
public class JobsController(
    JobConnectDbContext db,
    IAuditLogService auditLog,
    IFileStorageService fileStorage) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> Search(
        [FromQuery] string? q,
        [FromQuery] string? location,
        [FromQuery] int? categoryId,
        [FromQuery] int? employmentTypeId,
        [FromQuery] string sortBy = "newest",
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 10,
        CancellationToken ct = default)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 50);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var query = db.JobVacancies
            .AsNoTracking()
            .Include(v => v.EmployerProfile).ThenInclude(e => e.User)
            .Include(v => v.Category)
            .Include(v => v.EmploymentType)
            .Include(v => v.VacancyStatus)
            .Where(v => v.VacancyStatus.StatusName == VacancyStatusNames.Published
                        && v.ApplicationDeadline >= today
                        && v.EmployerProfile.User.AccountStatus == AccountStatuses.Active);

        if (!string.IsNullOrWhiteSpace(q))
        {
            var term = q.Trim().ToLower();
            query = query.Where(v =>
                v.JobTitle.ToLower().Contains(term)
                || v.JobDescription.ToLower().Contains(term)
                || v.Requirements.ToLower().Contains(term)
                || v.EmployerProfile.OrganizationName.ToLower().Contains(term)
                || v.Category.CategoryName.ToLower().Contains(term));
        }

        if (!string.IsNullOrWhiteSpace(location))
        {
            var loc = location.Trim().ToLower();
            query = query.Where(v => v.Location.ToLower().Contains(loc));
        }

        if (categoryId.HasValue && categoryId.Value > 0)
            query = query.Where(v => v.CategoryID == categoryId.Value);

        if (employmentTypeId.HasValue && employmentTypeId.Value > 0)
            query = query.Where(v => v.EmploymentTypeID == employmentTypeId.Value);

        query = sortBy.ToLowerInvariant() switch
        {
            "deadline" => query.OrderBy(v => v.ApplicationDeadline),
            _ => query.OrderByDescending(v => v.PostedAt)
        };

        var total = await query.CountAsync(ct);

        HashSet<int> appliedIds = [];
        if (User.Identity?.IsAuthenticated == true && User.IsInRole(RoleNames.JobSeeker))
        {
            var uid = User.TryGetUserId();
            if (uid.HasValue)
            {
                appliedIds = await db.Applications
                    .Where(a => a.JobSeekerProfile.UserID == uid.Value)
                    .Select(a => a.VacancyID)
                    .ToHashSetAsync(ct);
            }
        }

        var raw = await query
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(v => new
            {
                v,
                Org = v.EmployerProfile.OrganizationName,
                Cat = v.Category.CategoryName,
                Type = v.EmploymentType.TypeName,
                Status = v.VacancyStatus.StatusName,
                AppCount = v.Applications.Count
            })
            .ToListAsync(ct);

        var items = raw.Select(x => new JobVacancyListDto(
            x.v.VacancyID, x.v.JobTitle, x.v.EmployerProfileID, x.Org,
            fileStorage.FindLogoPath(x.v.EmployerProfileID) != null ? $"/api/employer/logo/{x.v.EmployerProfileID}" : null,
            x.v.CategoryID, x.Cat, x.v.EmploymentTypeID, x.Type,
            x.v.VacancyStatusID, x.Status,
            x.Status == VacancyStatusNames.Published && x.v.IsExpired ? VacancyStatusNames.Closed : x.Status,
            x.v.Location, x.v.NumberOfPositions, x.v.PostedAt, x.v.ApplicationDeadline,
            x.AppCount, appliedIds.Contains(x.v.VacancyID))).ToList();

        return Ok(new PagedResult<JobVacancyListDto>(items, total, page, pageSize));
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id, CancellationToken ct)
    {
        var v = await db.JobVacancies
            .AsNoTracking()
            .Include(x => x.EmployerProfile).ThenInclude(e => e.User)
            .Include(x => x.Category)
            .Include(x => x.EmploymentType)
            .Include(x => x.VacancyStatus)
            .Include(x => x.Applications)
            .FirstOrDefaultAsync(x => x.VacancyID == id, ct);

        if (v is null)
            return NotFound(new ApiErrorResponse("Job vacancy not found.", StatusCode: 404));

        var userId = User.TryGetUserId();
        var isAdmin = User.IsInRole(RoleNames.Administrator);
        var isOwner = userId.HasValue && v.EmployerProfile.UserID == userId.Value;

        if (!isAdmin && !isOwner && (v.VacancyStatus.StatusName != VacancyStatusNames.Published || v.EmployerProfile.User.AccountStatus != AccountStatuses.Active))
            return NotFound(new ApiErrorResponse("This job vacancy is no longer publicly available.", StatusCode: 404));

        var hasApplied = userId.HasValue && User.IsInRole(RoleNames.JobSeeker) &&
                         await db.Applications.AnyAsync(a => a.VacancyID == id && a.JobSeekerProfile.UserID == userId.Value, ct);

        var logoUrl = fileStorage.FindLogoPath(v.EmployerProfileID) != null
            ? $"/api/employer/logo/{v.EmployerProfileID}"
            : null;

        var effectiveStatus = v.VacancyStatus.StatusName == VacancyStatusNames.Published && v.IsExpired
            ? VacancyStatusNames.Closed
            : v.VacancyStatus.StatusName;

        return Ok(new JobVacancyDetailDto(
            v.VacancyID, v.JobTitle, v.JobDescription, v.Requirements,
            v.CategoryID, v.Category.CategoryName,
            v.EmploymentTypeID, v.EmploymentType.TypeName,
            v.VacancyStatusID, v.VacancyStatus.StatusName, effectiveStatus,
            v.Location, v.NumberOfPositions, v.PostedAt, v.ApplicationDeadline, v.UpdatedAt,
            v.Applications.Count, hasApplied,
            new EmployerPublicDto(
                v.EmployerProfileID, v.EmployerProfile.OrganizationName, v.EmployerProfile.Industry,
                v.EmployerProfile.OrganizationDescription, v.EmployerProfile.WebsiteURL,
                v.EmployerProfile.OrganizationPhone, v.EmployerProfile.OrganizationAddress, logoUrl)));
    }

    [HttpPost]
    [Authorize(Roles = RoleNames.Employer)]
    public async Task<IActionResult> Create([FromBody] JobVacancyUpsertRequest request, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var employer = await db.EmployerProfiles.FirstOrDefaultAsync(e => e.UserID == userId, ct);
        if (employer is null)
            return BadRequest(new ApiErrorResponse("Please complete your organization profile first.", StatusCode: 400));

        var err = await ValidateAsync(request, ct);
        if (err != null) return BadRequest(new ApiErrorResponse(err, StatusCode: 400));

        var targetStatusName = request.Status == VacancyStatusNames.Published ? VacancyStatusNames.Published : VacancyStatusNames.Draft;
        var status = await db.VacancyStatuses.FirstAsync(s => s.StatusName == targetStatusName, ct);

        var v = new JobVacancy
        {
            EmployerProfileID = employer.EmployerProfileID,
            CategoryID = request.CategoryId,
            EmploymentTypeID = request.EmploymentTypeId,
            VacancyStatusID = status.VacancyStatusID,
            JobTitle = request.JobTitle.Trim(),
            JobDescription = request.JobDescription.Trim(),
            Requirements = request.Requirements.Trim(),
            Location = request.Location.Trim(),
            NumberOfPositions = request.NumberOfPositions,
            ApplicationDeadline = request.ApplicationDeadline,
            PostedAt = DateTime.UtcNow
        };

        db.JobVacancies.Add(v);
        await db.SaveChangesAsync(ct);

        await auditLog.LogAsync(userId,
            targetStatusName == VacancyStatusNames.Published ? "VACANCY_PUBLISHED" : "VACANCY_CREATED",
            "JobVacancy", v.VacancyID.ToString(),
            $"Created vacancy '{v.JobTitle}' ({targetStatusName}).",
            HttpContext.Connection.RemoteIpAddress?.ToString(), ct);

        return await GetById(v.VacancyID, ct) is OkObjectResult ok
            ? CreatedAtAction(nameof(GetById), new { id = v.VacancyID }, ok.Value)
            : StatusCode(StatusCodes.Status201Created, new { id = v.VacancyID });
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = RoleNames.Employer)]
    public async Task<IActionResult> Update(int id, [FromBody] JobVacancyUpsertRequest request, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var v = await db.JobVacancies
            .Include(x => x.EmployerProfile)
            .Include(x => x.VacancyStatus)
            .FirstOrDefaultAsync(x => x.VacancyID == id, ct);

        if (v is null || v.VacancyStatus.StatusName == VacancyStatusNames.Removed)
            return NotFound(new ApiErrorResponse("Job vacancy not found.", StatusCode: 404));

        if (v.EmployerProfile.UserID != userId)
            return StatusCode(StatusCodes.Status403Forbidden,
                new ApiErrorResponse("You cannot edit another employer's vacancy.", StatusCode: 403));

        var err = await ValidateAsync(request, ct);
        if (err != null) return BadRequest(new ApiErrorResponse(err, StatusCode: 400));

        v.CategoryID = request.CategoryId;
        v.EmploymentTypeID = request.EmploymentTypeId;
        v.JobTitle = request.JobTitle.Trim();
        v.JobDescription = request.JobDescription.Trim();
        v.Requirements = request.Requirements.Trim();
        v.Location = request.Location.Trim();
        v.NumberOfPositions = request.NumberOfPositions;
        v.ApplicationDeadline = request.ApplicationDeadline;
        v.UpdatedAt = DateTime.UtcNow;

        if (request.Status is VacancyStatusNames.Draft or VacancyStatusNames.Published or VacancyStatusNames.Closed)
        {
            var status = await db.VacancyStatuses.FirstAsync(s => s.StatusName == request.Status, ct);
            v.VacancyStatusID = status.VacancyStatusID;
        }

        await db.SaveChangesAsync(ct);
        await auditLog.LogAsync(userId, "VACANCY_UPDATED", "JobVacancy", v.VacancyID.ToString(),
            $"Updated vacancy '{v.JobTitle}'.", HttpContext.Connection.RemoteIpAddress?.ToString(), ct);

        return await GetById(v.VacancyID, ct);
    }

    [HttpPatch("{id:int}/publish")]
    [Authorize(Roles = RoleNames.Employer)]
    public async Task<IActionResult> Publish(int id, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var v = await db.JobVacancies.Include(x => x.EmployerProfile).Include(x => x.VacancyStatus)
            .FirstOrDefaultAsync(x => x.VacancyID == id, ct);

        if (v is null || v.VacancyStatus.StatusName == VacancyStatusNames.Removed)
            return NotFound(new ApiErrorResponse("Job vacancy not found.", StatusCode: 404));

        if (v.EmployerProfile.UserID != userId)
            return StatusCode(StatusCodes.Status403Forbidden, new ApiErrorResponse("Access denied.", StatusCode: 403));

        if (v.ApplicationDeadline < DateOnly.FromDateTime(DateTime.UtcNow))
            return BadRequest(new ApiErrorResponse("Cannot publish a vacancy with an expired deadline.", StatusCode: 400));

        var pub = await db.VacancyStatuses.FirstAsync(s => s.StatusName == VacancyStatusNames.Published, ct);
        v.VacancyStatusID = pub.VacancyStatusID;
        v.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);

        await auditLog.LogAsync(userId, "VACANCY_PUBLISHED", "JobVacancy", id.ToString(),
            $"Published vacancy '{v.JobTitle}'.", HttpContext.Connection.RemoteIpAddress?.ToString(), ct);

        return Ok(new { message = "Vacancy published.", status = VacancyStatusNames.Published });
    }

    [HttpPatch("{id:int}/close")]
    [Authorize(Roles = RoleNames.Employer)]
    public async Task<IActionResult> Close(int id, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var v = await db.JobVacancies.Include(x => x.EmployerProfile).Include(x => x.VacancyStatus)
            .FirstOrDefaultAsync(x => x.VacancyID == id, ct);

        if (v is null || v.VacancyStatus.StatusName == VacancyStatusNames.Removed)
            return NotFound(new ApiErrorResponse("Job vacancy not found.", StatusCode: 404));

        if (v.EmployerProfile.UserID != userId)
            return StatusCode(StatusCodes.Status403Forbidden, new ApiErrorResponse("Access denied.", StatusCode: 403));

        var closed = await db.VacancyStatuses.FirstAsync(s => s.StatusName == VacancyStatusNames.Closed, ct);
        v.VacancyStatusID = closed.VacancyStatusID;
        v.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync(ct);

        await auditLog.LogAsync(userId, "VACANCY_CLOSED", "JobVacancy", id.ToString(),
            $"Closed vacancy '{v.JobTitle}'.", HttpContext.Connection.RemoteIpAddress?.ToString(), ct);

        return Ok(new { message = "Vacancy closed.", status = VacancyStatusNames.Closed });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = RoleNames.Employer)]
    public async Task<IActionResult> Delete(int id, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var v = await db.JobVacancies.Include(x => x.EmployerProfile).Include(x => x.Applications)
            .FirstOrDefaultAsync(x => x.VacancyID == id, ct);

        if (v is null) return NotFound(new ApiErrorResponse("Job vacancy not found.", StatusCode: 404));
        if (v.EmployerProfile.UserID != userId)
            return StatusCode(StatusCodes.Status403Forbidden, new ApiErrorResponse("Access denied.", StatusCode: 403));

        if (v.Applications.Count > 0)
        {
            var removed = await db.VacancyStatuses.FirstAsync(s => s.StatusName == VacancyStatusNames.Removed, ct);
            v.VacancyStatusID = removed.VacancyStatusID;
            v.UpdatedAt = DateTime.UtcNow;
        }
        else
        {
            db.JobVacancies.Remove(v);
        }
        await db.SaveChangesAsync(ct);

        await auditLog.LogAsync(userId, "VACANCY_DELETED", "JobVacancy", id.ToString(),
            $"Deleted/archived vacancy '{v.JobTitle}'.", HttpContext.Connection.RemoteIpAddress?.ToString(), ct);

        return Ok(new { message = "Vacancy removed successfully." });
    }

    private async Task<string?> ValidateAsync(JobVacancyUpsertRequest r, CancellationToken ct)
    {
        if (!await db.JobCategories.AnyAsync(c => c.CategoryID == r.CategoryId, ct))
            return "Selected job category does not exist.";
        if (!await db.EmploymentTypes.AnyAsync(t => t.EmploymentTypeID == r.EmploymentTypeId, ct))
            return "Selected employment type does not exist.";
        if (r.ApplicationDeadline < DateOnly.FromDateTime(DateTime.UtcNow))
            return "Application deadline must be today or a future date.";
        if (r.NumberOfPositions <= 0)
            return "Number of positions must be greater than zero.";
        return null;
    }
}
