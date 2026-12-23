using JobConnect.API.Data;
using JobConnect.API.DTOs;
using JobConnect.API.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace JobConnect.API.Controllers;

[ApiController]
[Route("api")]
public class CategoriesController(JobConnectDbContext db) : ControllerBase
{
    [HttpGet("categories")]
    public async Task<IActionResult> GetCategories(CancellationToken ct)
    {
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var items = await db.JobCategories
            .AsNoTracking()
            .OrderBy(c => c.CategoryName)
            .Select(c => new CategoryDto(
                c.CategoryID,
                c.CategoryName,
                c.Description,
                c.JobVacancies.Count(v =>
                    v.VacancyStatus.StatusName == VacancyStatusNames.Published
                    && v.ApplicationDeadline >= today
                    && v.EmployerProfile.User.AccountStatus == AccountStatuses.Active)))
            .ToListAsync(ct);

        return Ok(items);
    }

    [HttpGet("employment-types")]
    public async Task<IActionResult> GetEmploymentTypes(CancellationToken ct)
    {
        var items = await db.EmploymentTypes
            .AsNoTracking()
            .OrderBy(t => t.TypeName)
            .Select(t => new LookupItemDto(t.EmploymentTypeID, t.TypeName, null))
            .ToListAsync(ct);
        return Ok(items);
    }

    [HttpGet("vacancy-statuses")]
    public async Task<IActionResult> GetVacancyStatuses(CancellationToken ct)
    {
        var items = await db.VacancyStatuses
            .AsNoTracking()
            .OrderBy(s => s.VacancyStatusID)
            .Select(s => new LookupItemDto(s.VacancyStatusID, s.StatusName, null))
            .ToListAsync(ct);
        return Ok(items);
    }

    [HttpGet("application-statuses")]
    public async Task<IActionResult> GetApplicationStatuses(CancellationToken ct)
    {
        var items = await db.ApplicationStatuses
            .AsNoTracking()
            .OrderBy(s => s.ApplicationStatusID)
            .Select(s => new LookupItemDto(s.ApplicationStatusID, s.StatusName, s.Description))
            .ToListAsync(ct);
        return Ok(items);
    }

    [HttpGet("roles")]
    public async Task<IActionResult> GetRoles(CancellationToken ct)
    {
        var items = await db.Roles
            .AsNoTracking()
            .OrderBy(r => r.RoleID)
            .Select(r => new LookupItemDto(r.RoleID, r.RoleName, r.Description))
            .ToListAsync(ct);
        return Ok(items);
    }
}
