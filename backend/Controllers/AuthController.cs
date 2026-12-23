using JobConnect.API.Data;
using JobConnect.API.DTOs;
using JobConnect.API.Helpers;
using JobConnect.API.Models;
using JobConnect.API.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace JobConnect.API.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(
    JobConnectDbContext db,
    PasswordHasher<User> passwordHasher,
    IJwtService jwtService,
    IAuditLogService auditLog,
    IFileStorageService fileStorage) : ControllerBase
{
    [HttpPost("register")]
    public async Task<IActionResult> Register([FromBody] RegisterRequest request, CancellationToken ct)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        // Accept friendly alias "Seeker" and map cleanly to 3NF role "JobSeeker"
        var roleName = request.Role?.Trim() switch
        {
            "Seeker" or RoleNames.JobSeeker => RoleNames.JobSeeker,
            RoleNames.Employer => RoleNames.Employer,
            _ => string.Empty
        };

        if (string.IsNullOrEmpty(roleName))
            return BadRequest(new ApiErrorResponse("Public registration only allows 'Employer' or 'JobSeeker' accounts.", StatusCode: 400));

        if (!IsStrongPassword(request.Password))
            return BadRequest(new ApiErrorResponse(
                "Password must be at least 8 characters and include uppercase, lowercase, a digit, and a special character.",
                StatusCode: 400));

        if (roleName == RoleNames.Employer && string.IsNullOrWhiteSpace(request.OrganizationName))
            return BadRequest(new ApiErrorResponse("Organization name is required for employer accounts.", StatusCode: 400));

        if (await db.Users.AnyAsync(u => u.Email == email, ct))
            return Conflict(new ApiErrorResponse("An account with this email address already exists.", StatusCode: 409));

        var role = await db.Roles.FirstOrDefaultAsync(r => r.RoleName == roleName, ct);
        if (role is null)
            return BadRequest(new ApiErrorResponse($"Role '{roleName}' is not initialized in the database.", StatusCode: 400));

        var user = new User
        {
            FirstName = request.FirstName.Trim(),
            LastName = request.LastName.Trim(),
            Email = email,
            PhoneNumber = request.PhoneNumber?.Trim(),
            AccountStatus = AccountStatuses.Active,
            CreatedAt = DateTime.UtcNow
        };
        user.PasswordHash = passwordHasher.HashPassword(user, request.Password);

        await using var transaction = await db.Database.BeginTransactionAsync(ct);
        try
        {
            db.Users.Add(user);
            await db.SaveChangesAsync(ct);

            db.UserRoles.Add(new UserRole { UserID = user.UserID, RoleID = role.RoleID, AssignedAt = DateTime.UtcNow });

            string? orgName = null;
            if (roleName == RoleNames.Employer)
            {
                orgName = request.OrganizationName!.Trim();
                db.EmployerProfiles.Add(new EmployerProfile
                {
                    UserID = user.UserID,
                    OrganizationName = orgName,
                    OrganizationPhone = user.PhoneNumber,
                    CreatedAt = DateTime.UtcNow
                });
            }
            else
            {
                db.JobSeekerProfiles.Add(new JobSeekerProfile
                {
                    UserID = user.UserID,
                    CreatedAt = DateTime.UtcNow
                });
            }

            await db.SaveChangesAsync(ct);
            await auditLog.LogAsync(user.UserID, "USER_REGISTERED", "User", user.UserID.ToString(),
                $"Registered {roleName} account ({user.Email}).",
                HttpContext.Connection.RemoteIpAddress?.ToString(), ct);
            await transaction.CommitAsync(ct);

            var (token, expiresAt) = jwtService.GenerateToken(user, roleName);
            var summary = new UserSummaryDto(
                user.UserID, user.Email, user.FirstName, user.LastName, user.FullName,
                roleName, user.PhoneNumber, user.AccountStatus, user.CreatedAt, orgName);

            return StatusCode(StatusCodes.Status201Created, new AuthResponseDto(token, expiresAt, summary));
        }
        catch (DbUpdateException)
        {
            await transaction.RollbackAsync(ct);
            return Conflict(new ApiErrorResponse("An account with this email address already exists.", StatusCode: 409));
        }
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login([FromBody] LoginRequest request, CancellationToken ct)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users
            .Include(u => u.UserRoles).ThenInclude(ur => ur.Role)
            .Include(u => u.EmployerProfile)
            .Include(u => u.JobSeekerProfile).ThenInclude(p => p!.Documents)
            .FirstOrDefaultAsync(u => u.Email == email, ct);

        if (user is null)
            return Unauthorized(new ApiErrorResponse("Invalid email or password.", StatusCode: 401));

        if (passwordHasher.VerifyHashedPassword(user, user.PasswordHash, request.Password) == PasswordVerificationResult.Failed)
            return Unauthorized(new ApiErrorResponse("Invalid email or password.", StatusCode: 401));

        if (user.AccountStatus != AccountStatuses.Active)
            return StatusCode(StatusCodes.Status403Forbidden,
                new ApiErrorResponse($"Your account is currently '{user.AccountStatus}'. Please contact an administrator.", StatusCode: 403));

        var roleName = user.UserRoles.Select(ur => ur.Role.RoleName).FirstOrDefault() ?? RoleNames.JobSeeker;
        var (token, expiresAt) = jwtService.GenerateToken(user, roleName);

        await auditLog.LogAsync(user.UserID, "USER_LOGIN", "User", user.UserID.ToString(),
            $"{roleName} logged in ({user.Email}).",
            HttpContext.Connection.RemoteIpAddress?.ToString(), ct);

        return Ok(new AuthResponseDto(token, expiresAt, BuildUserSummary(user, roleName)));
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<IActionResult> Me(CancellationToken ct)
    {
        var userId = User.GetUserId();
        var user = await db.Users
            .AsNoTracking()
            .Include(u => u.UserRoles).ThenInclude(ur => ur.Role)
            .Include(u => u.EmployerProfile)
            .Include(u => u.JobSeekerProfile).ThenInclude(p => p!.Documents)
            .FirstOrDefaultAsync(u => u.UserID == userId, ct);

        if (user is null)
            return NotFound(new ApiErrorResponse("User account not found.", StatusCode: 404));

        var roleName = user.UserRoles.Select(ur => ur.Role.RoleName).FirstOrDefault() ?? RoleNames.JobSeeker;
        return Ok(BuildUserSummary(user, roleName));
    }

    public static bool IsStrongPassword(string password)
    {
        if (string.IsNullOrWhiteSpace(password) || password.Length < 8) return false;
        return password.Any(char.IsUpper)
            && password.Any(char.IsLower)
            && password.Any(char.IsDigit)
            && password.Any(c => !char.IsLetterOrDigit(c));
    }

    private UserSummaryDto BuildUserSummary(User user, string roleName)
    {
        var hasCv = user.JobSeekerProfile?.Documents.Any(d => d.DocumentType == DocumentTypes.CV) ?? false;
        var isComplete = roleName switch
        {
            RoleNames.Employer => user.EmployerProfile != null && !string.IsNullOrWhiteSpace(user.EmployerProfile.OrganizationName),
            RoleNames.JobSeeker => user.JobSeekerProfile != null
                && !string.IsNullOrWhiteSpace(user.FirstName)
                && !string.IsNullOrWhiteSpace(user.LastName)
                && !string.IsNullOrWhiteSpace(user.PhoneNumber)
                && !string.IsNullOrWhiteSpace(user.JobSeekerProfile.Address),
            _ => true
        };

        var logoUrl = user.EmployerProfile != null && fileStorage.FindLogoPath(user.EmployerProfile.EmployerProfileID) != null
            ? $"/api/employer/logo/{user.EmployerProfile.EmployerProfileID}"
            : null;

        return new UserSummaryDto(
            user.UserID, user.Email, user.FirstName, user.LastName, user.FullName,
            roleName, user.PhoneNumber, user.AccountStatus, user.CreatedAt,
            user.EmployerProfile?.OrganizationName, logoUrl, hasCv, isComplete);
    }
}
