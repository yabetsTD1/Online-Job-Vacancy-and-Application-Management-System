using System.Security.Claims;
using JobConnect.API.Controllers;
using JobConnect.API.Data;
using JobConnect.API.DTOs;
using JobConnect.API.Models;
using JobConnect.API.Services;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace JobConnect.Tests;

public class RecruitmentBusinessRulesTests
{
    private static (JobConnectDbContext Db, ServiceProvider Provider) CreateDb()
    {
        var dbName = $"JobConnect3NF_{Guid.NewGuid():N}";
        var services = new ServiceCollection();
        services.AddDbContext<JobConnectDbContext>(o =>
            o.UseInMemoryDatabase(dbName)
                .ConfigureWarnings(w => w.Ignore(InMemoryEventId.TransactionIgnoredWarning)));
        var provider = services.BuildServiceProvider();
        return (provider.GetRequiredService<JobConnectDbContext>(), provider);
    }

    private static IConfiguration CreateConfig() =>
        new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["Jwt:Key"] = "UNIT-TEST-Signing-Key-Must-Be-At-Least-32-Bytes-Long!",
                ["Jwt:Issuer"] = "JobConnect.Test",
                ["Jwt:Audience"] = "JobConnect.TestClient",
                ["Jwt:ExpiryHours"] = "2"
            })
            .Build();

    private static ControllerContext BuildContext(int? userId = null, string? role = null)
    {
        var httpContext = new DefaultHttpContext();
        if (userId.HasValue && !string.IsNullOrEmpty(role))
        {
            var identity = new ClaimsIdentity(
            [
                new Claim(ClaimTypes.NameIdentifier, userId.Value.ToString()),
                new Claim(ClaimTypes.Role, role)
            ], "TestAuth");
            httpContext.User = new ClaimsPrincipal(identity);
        }
        return new ControllerContext { HttpContext = httpContext };
    }

    private sealed class FakeFileStorage : IFileStorageService
    {
        public Task<(string StoredFileName, string RelativePath, string ContentType, long SizeBytes)> SaveDocumentAsync(IFormFile file, int jobSeekerProfileId, CancellationToken ct = default)
            => Task.FromResult(("fake.pdf", "documents/fake.pdf", "application/pdf", file.Length));
        public Task<string> SaveLogoAsync(IFormFile file, int employerProfileId, CancellationToken ct = default) => Task.FromResult("logos/fake.png");
        public string? FindLogoPath(int employerProfileId) => null;
        public Task<byte[]> ReadFileAsync(string relativePath, CancellationToken ct = default) => Task.FromResult(new byte[] { 1, 2, 3 });
        public bool FileExists(string relativePath) => true;
        public void DeleteFile(string relativePath) { }
        public string ResolveSafePath(string relativePath) => relativePath;
    }

    private static async Task<(User EmpUser, EmployerProfile Emp, User SeekerUser, JobSeekerProfile Seeker, Document Cv, JobCategory Cat, EmploymentType Type, VacancyStatus Published, VacancyStatus Draft, VacancyStatus Closed, VacancyStatus Removed)> SeedCoreAsync(JobConnectDbContext db)
    {
        var adminRole = new Role { RoleName = RoleNames.Administrator };
        var empRole = new Role { RoleName = RoleNames.Employer };
        var seekerRole = new Role { RoleName = RoleNames.JobSeeker };
        db.Roles.AddRange(adminRole, empRole, seekerRole);

        var cat = new JobCategory { CategoryName = "Technology" };
        var empType = new EmploymentType { TypeName = "Full-time" };
        var draft = new VacancyStatus { StatusName = VacancyStatusNames.Draft };
        var published = new VacancyStatus { StatusName = VacancyStatusNames.Published };
        var closed = new VacancyStatus { StatusName = VacancyStatusNames.Closed };
        var removed = new VacancyStatus { StatusName = VacancyStatusNames.Removed };
        db.JobCategories.Add(cat);
        db.EmploymentTypes.Add(empType);
        db.VacancyStatuses.AddRange(draft, published, closed, removed);
        db.ApplicationStatuses.AddRange(
            new ApplicationStatus { StatusName = ApplicationStatusNames.Submitted },
            new ApplicationStatus { StatusName = ApplicationStatusNames.UnderReview },
            new ApplicationStatus { StatusName = ApplicationStatusNames.Shortlisted },
            new ApplicationStatus { StatusName = ApplicationStatusNames.Rejected },
            new ApplicationStatus { StatusName = ApplicationStatusNames.Accepted });

        var hasher = new PasswordHasher<User>();
        var empUser = new User { FirstName = "Alice", LastName = "HR", Email = "emp@test.local", AccountStatus = AccountStatuses.Active };
        empUser.PasswordHash = hasher.HashPassword(empUser, "Strong@123");
        var seekerUser = new User { FirstName = "Bob", LastName = "Dev", Email = "seeker@test.local", PhoneNumber = "555-1234", AccountStatus = AccountStatuses.Active };
        seekerUser.PasswordHash = hasher.HashPassword(seekerUser, "Strong@123");
        db.Users.AddRange(empUser, seekerUser);
        await db.SaveChangesAsync();

        db.UserRoles.AddRange(
            new UserRole { UserID = empUser.UserID, RoleID = empRole.RoleID },
            new UserRole { UserID = seekerUser.UserID, RoleID = seekerRole.RoleID });

        var emp = new EmployerProfile { UserID = empUser.UserID, OrganizationName = "TestCorp" };
        var seeker = new JobSeekerProfile { UserID = seekerUser.UserID, Gender = "Male", Address = "Austin, TX", Education = "B.Sc. CS", ExperienceYears = 3.5m };
        db.EmployerProfiles.Add(emp);
        db.JobSeekerProfiles.Add(seeker);
        await db.SaveChangesAsync();

        var cv = new Document { JobSeekerProfileID = seeker.JobSeekerProfileID, DocumentType = DocumentTypes.CV, OriginalFileName = "bob-cv.pdf", StoredFilePath = "documents/bob-cv.pdf", ContentType = "application/pdf", FileSizeBytes = 1024 };
        db.Documents.Add(cv);
        await db.SaveChangesAsync();

        return (empUser, emp, seekerUser, seeker, cv, cat, empType, published, draft, closed, removed);
    }

    [Fact]
    public async Task Register_Succeeds_AndRejectsDuplicateAndAdmin()
    {
        var (db, _) = CreateDb();
        await SeedCoreAsync(db);
        var ctrl = new AuthController(db, new PasswordHasher<User>(), new JwtService(CreateConfig()), new AuditLogService(db), new FakeFileStorage())
        {
            ControllerContext = BuildContext()
        };

        var adminAttempt = await ctrl.Register(new RegisterRequest { FirstName = "Bad", LastName = "Guy", Email = "bad@x.com", Password = "Password@123", Role = RoleNames.Administrator }, default);
        Assert.IsType<BadRequestObjectResult>(adminAttempt);

        var ok = await ctrl.Register(new RegisterRequest { FirstName = "Jane", LastName = "Doe", Email = "jane@x.com", Password = "Password@123", Role = RoleNames.JobSeeker }, default);
        Assert.Equal(StatusCodes.Status201Created, Assert.IsType<ObjectResult>(ok).StatusCode);

        var dup = await ctrl.Register(new RegisterRequest { FirstName = "Jane", LastName = "Doe", Email = "jane@x.com", Password = "Password@123", Role = RoleNames.JobSeeker }, default);
        Assert.IsType<ConflictObjectResult>(dup);
    }

    [Fact]
    public async Task Login_RejectsDisabledAndWrongPassword()
    {
        var (db, _) = CreateDb();
        var (_, _, seekerUser, _, _, _, _, _, _, _, _) = await SeedCoreAsync(db);
        var ctrl = new AuthController(db, new PasswordHasher<User>(), new JwtService(CreateConfig()), new AuditLogService(db), new FakeFileStorage())
        {
            ControllerContext = BuildContext()
        };

        Assert.IsType<UnauthorizedObjectResult>(await ctrl.Login(new LoginRequest { Email = seekerUser.Email, Password = "WrongPassword!" }, default));

        seekerUser.AccountStatus = AccountStatuses.Disabled;
        await db.SaveChangesAsync();
        var disabled = await ctrl.Login(new LoginRequest { Email = seekerUser.Email, Password = "Strong@123" }, default);
        Assert.Equal(StatusCodes.Status403Forbidden, Assert.IsType<ObjectResult>(disabled).StatusCode);
    }

    [Fact]
    public async Task Apply_EnforcesCvOwnership_PreventsDuplicates_AndRejectsExpired()
    {
        var (db, _) = CreateDb();
        var (_, emp, seekerUser, seeker, cv, cat, type, published, _, _, _) = await SeedCoreAsync(db);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);

        var openVac = new JobVacancy { EmployerProfileID = emp.EmployerProfileID, CategoryID = cat.CategoryID, EmploymentTypeID = type.EmploymentTypeID, VacancyStatusID = published.VacancyStatusID, JobTitle = "Open", JobDescription = "Open role description text", Requirements = "C#", Location = "Remote", ApplicationDeadline = today.AddDays(10) };
        var expVac = new JobVacancy { EmployerProfileID = emp.EmployerProfileID, CategoryID = cat.CategoryID, EmploymentTypeID = type.EmploymentTypeID, VacancyStatusID = published.VacancyStatusID, JobTitle = "Expired", JobDescription = "Expired role description", Requirements = "C#", Location = "Remote", ApplicationDeadline = today.AddDays(-2) };
        db.JobVacancies.AddRange(openVac, expVac);

        var foreignCv = new Document { JobSeekerProfileID = 9999, DocumentType = DocumentTypes.CV, OriginalFileName = "other.pdf", StoredFilePath = "documents/other.pdf", ContentType = "application/pdf", FileSizeBytes = 100 };
        db.Documents.Add(foreignCv);
        await db.SaveChangesAsync();

        var ctrl = new ApplicationsController(db, new AuditLogService(db), new FakeFileStorage())
        {
            ControllerContext = BuildContext(seekerUser.UserID, RoleNames.JobSeeker)
        };

        // Foreign CV rejected (3NF note #2)
        Assert.IsType<BadRequestObjectResult>(await ctrl.Apply(openVac.VacancyID, new SubmitApplicationRequest { CvDocumentId = foreignCv.DocumentID }, default));

        // Valid apply succeeds
        var first = await ctrl.Apply(openVac.VacancyID, new SubmitApplicationRequest { CvDocumentId = cv.DocumentID, CoverLetter = "Ready to join." }, default);
        Assert.Equal(StatusCodes.Status201Created, Assert.IsType<ObjectResult>(first).StatusCode);

        // Duplicate rejected
        Assert.IsType<ConflictObjectResult>(await ctrl.Apply(openVac.VacancyID, new SubmitApplicationRequest { CvDocumentId = cv.DocumentID }, default));

        // Expired rejected
        Assert.IsType<BadRequestObjectResult>(await ctrl.Apply(expVac.VacancyID, new SubmitApplicationRequest { CvDocumentId = cv.DocumentID }, default));
    }

    [Fact]
    public async Task UpdateStatus_RecordsHistory_AndEnforcesOwnership()
    {
        var (db, _) = CreateDb();
        var (empUser, emp, _, seeker, cv, cat, type, published, _, _, _) = await SeedCoreAsync(db);
        var vac = new JobVacancy { EmployerProfileID = emp.EmployerProfileID, CategoryID = cat.CategoryID, EmploymentTypeID = type.EmploymentTypeID, VacancyStatusID = published.VacancyStatusID, JobTitle = "Dev", JobDescription = "Description text here 1234", Requirements = "C#", Location = "LA", ApplicationDeadline = DateOnly.FromDateTime(DateTime.UtcNow).AddDays(10) };
        db.JobVacancies.Add(vac);
        await db.SaveChangesAsync();

        var sub = await db.ApplicationStatuses.FirstAsync(s => s.StatusName == ApplicationStatusNames.Submitted);
        var app = new Application { VacancyID = vac.VacancyID, JobSeekerProfileID = seeker.JobSeekerProfileID, ApplicationStatusID = sub.ApplicationStatusID, CVDocumentID = cv.DocumentID };
        db.Applications.Add(app);
        await db.SaveChangesAsync();

        var ctrl = new ApplicationsController(db, new AuditLogService(db), new FakeFileStorage())
        {
            ControllerContext = BuildContext(empUser.UserID, RoleNames.Employer)
        };
        Assert.IsType<OkObjectResult>(await ctrl.UpdateStatus(app.ApplicationID, new UpdateApplicationStatusRequest { Status = ApplicationStatusNames.Shortlisted, Remarks = "Great fit" }, default));
        Assert.Single(await db.ApplicationStatusHistory.ToListAsync());

        ctrl.ControllerContext = BuildContext(9999, RoleNames.Employer);
        Assert.Equal(StatusCodes.Status403Forbidden, Assert.IsType<ObjectResult>(await ctrl.UpdateStatus(app.ApplicationID, new UpdateApplicationStatusRequest { Status = ApplicationStatusNames.Rejected }, default)).StatusCode);
    }

    [Fact]
    public async Task ExpiredVacancyClosingService_ClosesExpiredPublishedVacancies()
    {
        var (db, provider) = CreateDb();
        var (_, emp, _, _, _, cat, type, published, _, closed, _) = await SeedCoreAsync(db);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var expired = new JobVacancy { EmployerProfileID = emp.EmployerProfileID, CategoryID = cat.CategoryID, EmploymentTypeID = type.EmploymentTypeID, VacancyStatusID = published.VacancyStatusID, JobTitle = "Old Job", JobDescription = "Should be auto-closed", Requirements = "SQL", Location = "NYC", ApplicationDeadline = today.AddDays(-1) };
        db.JobVacancies.Add(expired);
        await db.SaveChangesAsync();

        var bg = new ExpiredVacancyClosingService(provider.GetRequiredService<IServiceScopeFactory>(), NullLogger<ExpiredVacancyClosingService>.Instance);
        var count = await bg.CloseExpiredVacanciesAsync();

        Assert.Equal(1, count);
        var reloaded = await db.JobVacancies.AsNoTracking().FirstAsync(v => v.VacancyID == expired.VacancyID);
        Assert.Equal(closed.VacancyStatusID, reloaded.VacancyStatusID);
        Assert.Contains(await db.AuditLogs.ToListAsync(), l => l.ActionType == "VACANCY_AUTO_CLOSED");
    }

    [Fact]
    public async Task DocumentDownload_BlocksUnauthorizedEmployer()
    {
        var (db, _) = CreateDb();
        var (_, _, _, _, cv, _, _, _, _, _, _) = await SeedCoreAsync(db);
        var ctrl = new DocumentsController(db, new FakeFileStorage())
        {
            ControllerContext = BuildContext(7777, RoleNames.Employer)
        };
        Assert.Equal(StatusCodes.Status403Forbidden, Assert.IsType<ObjectResult>(await ctrl.Download(cv.DocumentID, default)).StatusCode);
    }
}
