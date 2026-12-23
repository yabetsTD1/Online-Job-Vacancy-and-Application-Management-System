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
[Route("api/documents")]
[Authorize]
public class DocumentsController(
    JobConnectDbContext db,
    IFileStorageService fileStorage) : ControllerBase
{
    [HttpGet("{id:int}/download")]
    public async Task<IActionResult> Download(int id, CancellationToken ct)
    {
        var userId = User.GetUserId();
        var role = User.GetUserRole();

        var doc = await db.Documents
            .AsNoTracking()
            .Include(d => d.JobSeekerProfile)
            .FirstOrDefaultAsync(d => d.DocumentID == id, ct);

        if (doc is null)
            return NotFound(new ApiErrorResponse("Document not found.", StatusCode: 404));

        var allowed = role == RoleNames.Administrator || doc.JobSeekerProfile.UserID == userId;

        if (!allowed && role == RoleNames.Employer)
        {
            allowed = await db.Applications.AnyAsync(a =>
                a.CVDocumentID == id && a.Vacancy.EmployerProfile.UserID == userId, ct);
        }

        if (!allowed)
            return StatusCode(StatusCodes.Status403Forbidden,
                new ApiErrorResponse("You are not authorized to access this document.", StatusCode: 403));

        if (!fileStorage.FileExists(doc.StoredFilePath))
            return NotFound(new ApiErrorResponse("Stored file not found on the server.", StatusCode: 404));

        var bytes = await fileStorage.ReadFileAsync(doc.StoredFilePath, ct);
        return File(bytes, doc.ContentType ?? "application/octet-stream", doc.OriginalFileName);
    }
}
