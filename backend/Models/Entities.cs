using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace JobConnect.API.Models;

public static class RoleNames
{
    public const string Administrator = "Administrator";
    public const string Employer = "Employer";
    public const string JobSeeker = "JobSeeker";
}

public static class AccountStatuses
{
    public const string Active = "Active";
    public const string Disabled = "Disabled";
    public const string Pending = "Pending";

    public static readonly string[] All = [Active, Disabled, Pending];
}

public static class VacancyStatusNames
{
    public const string Draft = "Draft";
    public const string Published = "Published";
    public const string Closed = "Closed";
    public const string Removed = "Removed";

    public static readonly string[] All = [Draft, Published, Closed, Removed];
}

public static class ApplicationStatusNames
{
    public const string Submitted = "Submitted";
    public const string UnderReview = "Under Review";
    public const string Shortlisted = "Shortlisted";
    public const string Rejected = "Rejected";
    public const string Accepted = "Accepted";

    public static readonly string[] All = [Submitted, UnderReview, Shortlisted, Rejected, Accepted];
    public static readonly string[] EmployerDecisions = [UnderReview, Shortlisted, Rejected, Accepted];
}

public static class DocumentTypes
{
    public const string CV = "CV";
    public const string CoverLetter = "CoverLetter";
    public const string Certificate = "Certificate";
    public const string Other = "Other";

    public static readonly string[] All = [CV, CoverLetter, Certificate, Other];
}

/* 1. dbo.Users */
public class User
{
    [Key]
    public int UserID { get; set; }

    [Required, MaxLength(80)]
    public string FirstName { get; set; } = string.Empty;

    [Required, MaxLength(80)]
    public string LastName { get; set; } = string.Empty;

    [Required, MaxLength(254)]
    public string Email { get; set; } = string.Empty;

    [Required, MaxLength(255)]
    public string PasswordHash { get; set; } = string.Empty;

    [MaxLength(30)]
    public string? PhoneNumber { get; set; }

    [Required, MaxLength(20)]
    public string AccountStatus { get; set; } = AccountStatuses.Active;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? UpdatedAt { get; set; }

    public ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
    public EmployerProfile? EmployerProfile { get; set; }
    public JobSeekerProfile? JobSeekerProfile { get; set; }
    public ICollection<AuditLog> AuditLogs { get; set; } = new List<AuditLog>();

    [NotMapped]
    public string FullName => $"{FirstName} {LastName}".Trim();

    [NotMapped]
    public bool IsActive => AccountStatus == AccountStatuses.Active;
}

/* 2. dbo.Roles & dbo.UserRoles */
public class Role
{
    [Key]
    public int RoleID { get; set; }

    [Required, MaxLength(30)]
    public string RoleName { get; set; } = string.Empty;

    [MaxLength(250)]
    public string? Description { get; set; }

    public ICollection<UserRole> UserRoles { get; set; } = new List<UserRole>();
}

public class UserRole
{
    public int UserID { get; set; }
    public User User { get; set; } = null!;

    public int RoleID { get; set; }
    public Role Role { get; set; } = null!;

    public DateTime AssignedAt { get; set; } = DateTime.UtcNow;
}

/* 3. dbo.EmployerProfiles & dbo.JobSeekerProfiles */
public class EmployerProfile
{
    [Key]
    public int EmployerProfileID { get; set; }

    public int UserID { get; set; }
    public User User { get; set; } = null!;

    [Required, MaxLength(180)]
    public string OrganizationName { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? Industry { get; set; }

    public string? OrganizationDescription { get; set; }

    [MaxLength(500)]
    public string? WebsiteURL { get; set; }

    [MaxLength(30)]
    public string? OrganizationPhone { get; set; }

    [MaxLength(250)]
    public string? OrganizationAddress { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<JobVacancy> JobVacancies { get; set; } = new List<JobVacancy>();
}

public class JobSeekerProfile
{
    [Key]
    public int JobSeekerProfileID { get; set; }

    public int UserID { get; set; }
    public User User { get; set; } = null!;

    public DateOnly? DateOfBirth { get; set; }

    [MaxLength(30)]
    public string? Gender { get; set; }

    [MaxLength(250)]
    public string? Address { get; set; }

    public string? ProfessionalSummary { get; set; }

    [MaxLength(250)]
    public string? Education { get; set; }

    [Column(TypeName = "decimal(4,1)")]
    public decimal? ExperienceYears { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public ICollection<Document> Documents { get; set; } = new List<Document>();
    public ICollection<Application> Applications { get; set; } = new List<Application>();
}

/* 4. Lookup tables */
public class JobCategory
{
    [Key]
    public int CategoryID { get; set; }

    [Required, MaxLength(100)]
    public string CategoryName { get; set; } = string.Empty;

    [MaxLength(250)]
    public string? Description { get; set; }

    public ICollection<JobVacancy> JobVacancies { get; set; } = new List<JobVacancy>();
}

public class EmploymentType
{
    [Key]
    public int EmploymentTypeID { get; set; }

    [Required, MaxLength(50)]
    public string TypeName { get; set; } = string.Empty;

    public ICollection<JobVacancy> JobVacancies { get; set; } = new List<JobVacancy>();
}

public class VacancyStatus
{
    [Key]
    public int VacancyStatusID { get; set; }

    [Required, MaxLength(30)]
    public string StatusName { get; set; } = string.Empty;

    public ICollection<JobVacancy> JobVacancies { get; set; } = new List<JobVacancy>();
}

/* 5. dbo.JobVacancies */
public class JobVacancy
{
    [Key]
    public int VacancyID { get; set; }

    public int EmployerProfileID { get; set; }
    public EmployerProfile EmployerProfile { get; set; } = null!;

    public int CategoryID { get; set; }
    public JobCategory Category { get; set; } = null!;

    public int EmploymentTypeID { get; set; }
    public EmploymentType EmploymentType { get; set; } = null!;

    public int VacancyStatusID { get; set; }
    public VacancyStatus VacancyStatus { get; set; } = null!;

    [Required, MaxLength(180)]
    public string JobTitle { get; set; } = string.Empty;

    [Required]
    public string JobDescription { get; set; } = string.Empty;

    [Required]
    public string Requirements { get; set; } = string.Empty;

    [Required, MaxLength(180)]
    public string Location { get; set; } = string.Empty;

    public int NumberOfPositions { get; set; } = 1;
    public DateTime PostedAt { get; set; } = DateTime.UtcNow;
    public DateOnly ApplicationDeadline { get; set; }
    public DateTime? UpdatedAt { get; set; }

    public ICollection<Application> Applications { get; set; } = new List<Application>();

    [NotMapped]
    public bool IsExpired => ApplicationDeadline < DateOnly.FromDateTime(DateTime.UtcNow);
}

/* 6. dbo.Documents */
public class Document
{
    [Key]
    public int DocumentID { get; set; }

    public int JobSeekerProfileID { get; set; }
    public JobSeekerProfile JobSeekerProfile { get; set; } = null!;

    [Required, MaxLength(30)]
    public string DocumentType { get; set; } = DocumentTypes.CV;

    [Required, MaxLength(255)]
    public string OriginalFileName { get; set; } = string.Empty;

    [Required, MaxLength(1000)]
    public string StoredFilePath { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? ContentType { get; set; }

    public long? FileSizeBytes { get; set; }
    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
}

/* 7. dbo.ApplicationStatuses */
public class ApplicationStatus
{
    [Key]
    public int ApplicationStatusID { get; set; }

    [Required, MaxLength(30)]
    public string StatusName { get; set; } = string.Empty;

    [MaxLength(250)]
    public string? Description { get; set; }

    public ICollection<Application> Applications { get; set; } = new List<Application>();
}

/* 8. dbo.Applications */
public class Application
{
    [Key]
    public int ApplicationID { get; set; }

    public int VacancyID { get; set; }
    public JobVacancy Vacancy { get; set; } = null!;

    public int JobSeekerProfileID { get; set; }
    public JobSeekerProfile JobSeekerProfile { get; set; } = null!;

    public int ApplicationStatusID { get; set; }
    public ApplicationStatus ApplicationStatus { get; set; } = null!;

    public int? CVDocumentID { get; set; }
    public Document? CVDocument { get; set; }

    public string? CoverLetter { get; set; }
    public DateTime AppliedAt { get; set; } = DateTime.UtcNow;
    public DateTime? LastUpdatedAt { get; set; }

    public ICollection<ApplicationStatusHistory> StatusHistory { get; set; } = new List<ApplicationStatusHistory>();
}

/* 9. dbo.ApplicationStatusHistory */
public class ApplicationStatusHistory
{
    [Key]
    public int HistoryID { get; set; }

    public int ApplicationID { get; set; }
    public Application Application { get; set; } = null!;

    public int ApplicationStatusID { get; set; }
    public ApplicationStatus ApplicationStatus { get; set; } = null!;

    public int ChangedByUserID { get; set; }
    public User ChangedByUser { get; set; } = null!;

    public DateTime ChangedAt { get; set; } = DateTime.UtcNow;

    [MaxLength(1000)]
    public string? Remarks { get; set; }
}

/* 10. dbo.AuditLogs */
public class AuditLog
{
    [Key]
    public long AuditLogID { get; set; }

    public int? UserID { get; set; }
    public User? User { get; set; }

    [Required, MaxLength(100)]
    public string ActionType { get; set; } = string.Empty;

    [MaxLength(100)]
    public string? EntityName { get; set; }

    [MaxLength(100)]
    public string? EntityID { get; set; }

    [MaxLength(1000)]
    public string? ActionDetails { get; set; }

    [MaxLength(45)]
    public string? IPAddress { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
