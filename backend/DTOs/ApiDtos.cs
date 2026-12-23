using System.ComponentModel.DataAnnotations;

namespace JobConnect.API.DTOs;

public record PagedResult<T>(
    IReadOnlyList<T> Items,
    int TotalCount,
    int Page,
    int PageSize)
{
    public int TotalPages => PageSize > 0 ? (int)Math.Ceiling((double)TotalCount / PageSize) : 0;
}

public record ApiErrorResponse(
    string Message,
    IDictionary<string, string[]>? Errors = null,
    int StatusCode = 400);

// Auth DTOs
public class RegisterRequest
{
    [Required(ErrorMessage = "First name is required.")]
    [StringLength(80, MinimumLength = 2)]
    public string FirstName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Last name is required.")]
    [StringLength(80, MinimumLength = 2)]
    public string LastName { get; set; } = string.Empty;

    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress(ErrorMessage = "Please enter a valid email address.")]
    [StringLength(254)]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    [StringLength(128, MinimumLength = 8, ErrorMessage = "Password must be at least 8 characters.")]
    public string Password { get; set; } = string.Empty;

    [Required(ErrorMessage = "Role is required.")]
    public string Role { get; set; } = string.Empty; // "Employer" or "JobSeeker"

    [StringLength(30)]
    public string? PhoneNumber { get; set; }

    [StringLength(180)]
    public string? OrganizationName { get; set; }
}

public class LoginRequest
{
    [Required(ErrorMessage = "Email is required.")]
    [EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required(ErrorMessage = "Password is required.")]
    public string Password { get; set; } = string.Empty;
}

public record UserSummaryDto(
    int UserId,
    string Email,
    string FirstName,
    string LastName,
    string FullName,
    string Role,
    string? PhoneNumber,
    string AccountStatus,
    DateTime CreatedAt,
    string? OrganizationName = null,
    string? LogoUrl = null,
    bool HasCv = false,
    bool IsProfileComplete = false);

public record AuthResponseDto(
    string Token,
    DateTime ExpiresAt,
    UserSummaryDto User);

// Lookup DTOs
public record CategoryDto(int CategoryId, string CategoryName, string? Description, int ActiveVacancyCount);
public record LookupItemDto(int Id, string Name, string? Description = null);

// Employer DTOs
public class UpdateEmployerProfileRequest
{
    [Required, StringLength(180, MinimumLength = 2)]
    public string OrganizationName { get; set; } = string.Empty;

    [StringLength(80)] public string? FirstName { get; set; }
    [StringLength(80)] public string? LastName { get; set; }
    [StringLength(100)] public string? Industry { get; set; }
    public string? OrganizationDescription { get; set; }
    [Url(ErrorMessage = "Website URL must include https://"), StringLength(500)] public string? WebsiteUrl { get; set; }
    [StringLength(30)] public string? OrganizationPhone { get; set; }
    [StringLength(250)] public string? OrganizationAddress { get; set; }
}

public record EmployerProfileDto(
    int EmployerProfileId,
    int UserId,
    string FirstName,
    string LastName,
    string Email,
    string OrganizationName,
    string? Industry,
    string? OrganizationDescription,
    string? WebsiteUrl,
    string? OrganizationPhone,
    string? OrganizationAddress,
    string? LogoUrl,
    DateTime CreatedAt);

// Job Vacancy DTOs
public class JobVacancyUpsertRequest
{
    [Required, StringLength(180, MinimumLength = 3)]
    public string JobTitle { get; set; } = string.Empty;

    [Required, Range(1, int.MaxValue)]
    public int CategoryId { get; set; }

    [Required, Range(1, int.MaxValue)]
    public int EmploymentTypeId { get; set; }

    [Required, MinLength(20, ErrorMessage = "Job description must be at least 20 characters.")]
    public string JobDescription { get; set; } = string.Empty;

    [Required]
    public string Requirements { get; set; } = string.Empty;

    [Required, StringLength(180)]
    public string Location { get; set; } = string.Empty;

    [Range(1, 500)]
    public int NumberOfPositions { get; set; } = 1;

    [Required]
    public DateOnly ApplicationDeadline { get; set; }

    public string Status { get; set; } = "Draft"; // Draft, Published, Closed
}

public record JobVacancyListDto(
    int VacancyId,
    string JobTitle,
    int EmployerProfileId,
    string OrganizationName,
    string? OrganizationLogoUrl,
    int CategoryId,
    string CategoryName,
    int EmploymentTypeId,
    string EmploymentTypeName,
    int VacancyStatusId,
    string StatusName,
    string EffectiveStatus,
    string Location,
    int NumberOfPositions,
    DateTime PostedAt,
    DateOnly ApplicationDeadline,
    int ApplicantCount,
    bool HasApplied);

public record JobVacancyDetailDto(
    int VacancyId,
    string JobTitle,
    string JobDescription,
    string Requirements,
    int CategoryId,
    string CategoryName,
    int EmploymentTypeId,
    string EmploymentTypeName,
    int VacancyStatusId,
    string StatusName,
    string EffectiveStatus,
    string Location,
    int NumberOfPositions,
    DateTime PostedAt,
    DateOnly ApplicationDeadline,
    DateTime? UpdatedAt,
    int ApplicantCount,
    bool HasApplied,
    EmployerPublicDto Employer);

public record EmployerPublicDto(
    int EmployerProfileId,
    string OrganizationName,
    string? Industry,
    string? OrganizationDescription,
    string? WebsiteUrl,
    string? OrganizationPhone,
    string? OrganizationAddress,
    string? LogoUrl);

// Seeker DTOs
public class UpdateSeekerProfileRequest
{
    [Required, StringLength(80, MinimumLength = 2)] public string FirstName { get; set; } = string.Empty;
    [Required, StringLength(80, MinimumLength = 2)] public string LastName { get; set; } = string.Empty;
    [StringLength(30)] public string? PhoneNumber { get; set; }
    public DateOnly? DateOfBirth { get; set; }
    [StringLength(30)] public string? Gender { get; set; }
    [StringLength(250)] public string? Address { get; set; }
    public string? ProfessionalSummary { get; set; }
    [StringLength(250)] public string? Education { get; set; }
    [Range(0, 60, ErrorMessage = "Experience years must be between 0 and 60.")] public decimal? ExperienceYears { get; set; }
}

public record DocumentDto(
    int DocumentId,
    string DocumentType,
    string OriginalFileName,
    string? ContentType,
    long? FileSizeBytes,
    DateTime UploadedAt);

public record SeekerProfileDto(
    int JobSeekerProfileId,
    int UserId,
    string FirstName,
    string LastName,
    string Email,
    string? PhoneNumber,
    DateOnly? DateOfBirth,
    string? Gender,
    string? Address,
    string? ProfessionalSummary,
    string? Education,
    decimal? ExperienceYears,
    bool IsProfileComplete,
    IReadOnlyList<DocumentDto> Documents,
    DateTime CreatedAt);

// Application DTOs
public class SubmitApplicationRequest
{
    public int? CvDocumentId { get; set; }
    public string? CoverLetter { get; set; }
}

public class UpdateApplicationStatusRequest
{
    [Required] public string Status { get; set; } = string.Empty;
    [StringLength(1000)] public string? Remarks { get; set; }
}

public record StatusHistoryDto(
    int HistoryId,
    string StatusName,
    string ChangedByName,
    string? Remarks,
    DateTime ChangedAt);

public record ApplicationSummaryDto(
    int ApplicationId,
    int VacancyId,
    string JobTitle,
    string OrganizationName,
    string? OrganizationLogoUrl,
    string Location,
    string EmploymentTypeName,
    string ApplicantName,
    string ApplicantEmail,
    string? ApplicantAddress,
    string StatusName,
    DateTime AppliedAt,
    DateTime? LastUpdatedAt,
    DateOnly ApplicationDeadline,
    bool HasCv);

public record ApplicantSnapshotDto(
    int UserId,
    int JobSeekerProfileId,
    string FullName,
    string Email,
    string? PhoneNumber,
    DateOnly? DateOfBirth,
    string? Gender,
    string? Address,
    string? Education,
    decimal? ExperienceYears,
    string? ProfessionalSummary);

public record ApplicationDetailDto(
    int ApplicationId,
    int VacancyId,
    string JobTitle,
    string CategoryName,
    string Location,
    string EmploymentTypeName,
    DateOnly ApplicationDeadline,
    string OrganizationName,
    string? OrganizationLogoUrl,
    string? CoverLetter,
    string StatusName,
    DateTime AppliedAt,
    DateTime? LastUpdatedAt,
    ApplicantSnapshotDto Applicant,
    DocumentDto? CvDocument,
    IReadOnlyList<StatusHistoryDto> StatusHistory);

// Admin DTOs
public class UpdateUserAccountStatusRequest
{
    [Required] public string AccountStatus { get; set; } = "Active"; // Active, Disabled, Pending
}

public class RemoveVacancyRequest
{
    [StringLength(500)] public string? Reason { get; set; }
}

public record AdminUserListDto(
    int UserId,
    string Email,
    string FirstName,
    string LastName,
    string FullName,
    string Role,
    string? PhoneNumber,
    string AccountStatus,
    DateTime CreatedAt,
    string? OrganizationName,
    int VacancyCount,
    int ApplicationCount);

public record AuditLogDto(
    long AuditLogId,
    int? UserId,
    string UserName,
    string? UserRole,
    string ActionType,
    string? EntityName,
    string? EntityId,
    string? ActionDetails,
    string? IpAddress,
    DateTime CreatedAt);

public record AdminUserDetailDto(
    int UserId,
    string Email,
    string FirstName,
    string LastName,
    string FullName,
    string Role,
    string? PhoneNumber,
    string AccountStatus,
    DateTime CreatedAt,
    DateTime? UpdatedAt,
    EmployerProfileDto? EmployerProfile,
    int VacancyCount,
    int ApplicationCount,
    IReadOnlyList<AuditLogDto> RecentLogs);

// Dashboard DTOs
public record ChartPointDto(string Label, int Count);
public record ApplicationTrendDto(string Period, int Applications, int Shortlisted, int Accepted);

public record AdminDashboardDto(
    int TotalUsers,
    int TotalSeekers,
    int TotalEmployers,
    int ActiveUsers,
    int DisabledUsers,
    int TotalVacancies,
    int ActiveVacancies,
    int ClosedVacancies,
    int DraftVacancies,
    int RemovedVacancies,
    int TotalApplications,
    IReadOnlyList<ChartPointDto> ApplicationsByStatus,
    IReadOnlyList<ApplicationTrendDto> MonthlyTrend,
    IReadOnlyList<AdminUserListDto> RecentRegistrations,
    IReadOnlyList<AuditLogDto> RecentLogs);

public record EmployerDashboardDto(
    int TotalVacancies,
    int PublishedVacancies,
    int DraftVacancies,
    int ClosedVacancies,
    int TotalApplicants,
    int PendingApplications,
    int ShortlistedApplicants,
    int AcceptedApplicants,
    int RejectedApplicants,
    IReadOnlyList<ChartPointDto> ApplicationsByStatus,
    IReadOnlyList<ChartPointDto> ApplicantsPerVacancy,
    IReadOnlyList<ApplicationSummaryDto> RecentApplications,
    IReadOnlyList<JobVacancyListDto> RecentVacancies);

public record SeekerDashboardDto(
    int AvailableOpportunities,
    int TotalApplications,
    int SubmittedApplications,
    int UnderReviewApplications,
    int ShortlistedApplications,
    int AcceptedApplications,
    int RejectedApplications,
    bool HasCv,
    bool IsProfileComplete,
    int DocumentCount,
    IReadOnlyList<ChartPointDto> ApplicationsByStatus,
    IReadOnlyList<ApplicationSummaryDto> RecentApplications,
    IReadOnlyList<JobVacancyListDto> LatestJobs);
