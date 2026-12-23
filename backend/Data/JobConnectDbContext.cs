using JobConnect.API.Models;
using Microsoft.EntityFrameworkCore;

namespace JobConnect.API.Data;

public class JobConnectDbContext(DbContextOptions<JobConnectDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<UserRole> UserRoles => Set<UserRole>();
    public DbSet<EmployerProfile> EmployerProfiles => Set<EmployerProfile>();
    public DbSet<JobSeekerProfile> JobSeekerProfiles => Set<JobSeekerProfile>();
    public DbSet<JobCategory> JobCategories => Set<JobCategory>();
    public DbSet<EmploymentType> EmploymentTypes => Set<EmploymentType>();
    public DbSet<VacancyStatus> VacancyStatuses => Set<VacancyStatus>();
    public DbSet<JobVacancy> JobVacancies => Set<JobVacancy>();
    public DbSet<Document> Documents => Set<Document>();
    public DbSet<ApplicationStatus> ApplicationStatuses => Set<ApplicationStatus>();
    public DbSet<Application> Applications => Set<Application>();
    public DbSet<ApplicationStatusHistory> ApplicationStatusHistory => Set<ApplicationStatusHistory>();
    public DbSet<AuditLog> AuditLogs => Set<AuditLog>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(e =>
        {
            e.ToTable("Users", t =>
                t.HasCheckConstraint("CK_Users_AccountStatus", "AccountStatus IN ('Active', 'Disabled', 'Pending')"));
            e.HasIndex(u => u.Email).IsUnique().HasDatabaseName("UQ_Users_Email");
            e.Property(u => u.AccountStatus).HasMaxLength(20).IsUnicode(false).HasDefaultValue(AccountStatuses.Active);
            e.Property(u => u.CreatedAt).HasColumnType("datetime2(0)").HasDefaultValueSql("SYSUTCDATETIME()");
            e.Property(u => u.UpdatedAt).HasColumnType("datetime2(0)");
        });

        modelBuilder.Entity<Role>(e =>
        {
            e.ToTable("Roles");
            e.HasIndex(r => r.RoleName).IsUnique().HasDatabaseName("UQ_Roles_RoleName");
            e.Property(r => r.RoleName).HasMaxLength(30).IsUnicode(false);
        });

        modelBuilder.Entity<UserRole>(e =>
        {
            e.ToTable("UserRoles");
            e.HasKey(ur => new { ur.UserID, ur.RoleID }).HasName("PK_UserRoles");
            e.Property(ur => ur.AssignedAt).HasColumnType("datetime2(0)").HasDefaultValueSql("SYSUTCDATETIME()");
            e.HasOne(ur => ur.User)
                .WithMany(u => u.UserRoles)
                .HasForeignKey(ur => ur.UserID)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("FK_UserRoles_Users");
            e.HasOne(ur => ur.Role)
                .WithMany(r => r.UserRoles)
                .HasForeignKey(ur => ur.RoleID)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_UserRoles_Roles");
        });

        modelBuilder.Entity<EmployerProfile>(e =>
        {
            e.ToTable("EmployerProfiles");
            e.HasIndex(p => p.UserID).IsUnique().HasDatabaseName("UQ_EmployerProfiles_UserID");
            e.Property(p => p.CreatedAt).HasColumnType("datetime2(0)").HasDefaultValueSql("SYSUTCDATETIME()");
            e.HasOne(p => p.User)
                .WithOne(u => u.EmployerProfile)
                .HasForeignKey<EmployerProfile>(p => p.UserID)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_EmployerProfiles_Users");
        });

        modelBuilder.Entity<JobSeekerProfile>(e =>
        {
            e.ToTable("JobSeekerProfiles", t =>
                t.HasCheckConstraint("CK_JobSeekerProfiles_ExperienceYears", "ExperienceYears IS NULL OR ExperienceYears >= 0"));
            e.HasIndex(p => p.UserID).IsUnique().HasDatabaseName("UQ_JobSeekerProfiles_UserID");
            e.Property(p => p.ExperienceYears).HasPrecision(4, 1);
            e.Property(p => p.CreatedAt).HasColumnType("datetime2(0)").HasDefaultValueSql("SYSUTCDATETIME()");
            e.HasOne(p => p.User)
                .WithOne(u => u.JobSeekerProfile)
                .HasForeignKey<JobSeekerProfile>(p => p.UserID)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_JobSeekerProfiles_Users");
        });

        modelBuilder.Entity<JobCategory>(e =>
        {
            e.ToTable("JobCategories");
            e.HasIndex(c => c.CategoryName).IsUnique().HasDatabaseName("UQ_JobCategories_CategoryName");
        });

        modelBuilder.Entity<EmploymentType>(e =>
        {
            e.ToTable("EmploymentTypes");
            e.HasIndex(t => t.TypeName).IsUnique().HasDatabaseName("UQ_EmploymentTypes_TypeName");
        });

        modelBuilder.Entity<VacancyStatus>(e =>
        {
            e.ToTable("VacancyStatuses");
            e.HasIndex(s => s.StatusName).IsUnique().HasDatabaseName("UQ_VacancyStatuses_StatusName");
            e.Property(s => s.StatusName).HasMaxLength(30).IsUnicode(false);
        });

        modelBuilder.Entity<JobVacancy>(e =>
        {
            e.ToTable("JobVacancies", t =>
                t.HasCheckConstraint("CK_JobVacancies_NumberOfPositions", "NumberOfPositions > 0"));
            e.Property(v => v.NumberOfPositions).HasDefaultValue(1);
            e.Property(v => v.PostedAt).HasColumnType("datetime2(0)").HasDefaultValueSql("SYSUTCDATETIME()");
            e.Property(v => v.UpdatedAt).HasColumnType("datetime2(0)");

            e.HasIndex(v => new { v.VacancyStatusID, v.CategoryID, v.EmploymentTypeID, v.Location })
                .HasDatabaseName("IX_JobVacancies_Search");
            e.HasIndex(v => v.ApplicationDeadline).HasDatabaseName("IX_JobVacancies_Deadline");
            e.HasIndex(v => v.EmployerProfileID).HasDatabaseName("IX_JobVacancies_Employer");

            e.HasOne(v => v.EmployerProfile)
                .WithMany(emp => emp.JobVacancies)
                .HasForeignKey(v => v.EmployerProfileID)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_JobVacancies_EmployerProfiles");

            e.HasOne(v => v.Category)
                .WithMany(c => c.JobVacancies)
                .HasForeignKey(v => v.CategoryID)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_JobVacancies_JobCategories");

            e.HasOne(v => v.EmploymentType)
                .WithMany(t => t.JobVacancies)
                .HasForeignKey(v => v.EmploymentTypeID)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_JobVacancies_EmploymentTypes");

            e.HasOne(v => v.VacancyStatus)
                .WithMany(s => s.JobVacancies)
                .HasForeignKey(v => v.VacancyStatusID)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_JobVacancies_VacancyStatuses");
        });

        modelBuilder.Entity<Document>(e =>
        {
            e.ToTable("Documents", t =>
            {
                t.HasCheckConstraint("CK_Documents_DocumentType", "DocumentType IN ('CV', 'CoverLetter', 'Certificate', 'Other')");
                t.HasCheckConstraint("CK_Documents_FileSize", "FileSizeBytes IS NULL OR FileSizeBytes >= 0");
            });
            e.Property(d => d.DocumentType).HasMaxLength(30).IsUnicode(false);
            e.Property(d => d.UploadedAt).HasColumnType("datetime2(0)").HasDefaultValueSql("SYSUTCDATETIME()");
            e.HasOne(d => d.JobSeekerProfile)
                .WithMany(p => p.Documents)
                .HasForeignKey(d => d.JobSeekerProfileID)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Documents_JobSeekerProfiles");
        });

        modelBuilder.Entity<ApplicationStatus>(e =>
        {
            e.ToTable("ApplicationStatuses");
            e.HasIndex(s => s.StatusName).IsUnique().HasDatabaseName("UQ_ApplicationStatuses_StatusName");
            e.Property(s => s.StatusName).HasMaxLength(30).IsUnicode(false);
        });

        modelBuilder.Entity<Application>(e =>
        {
            e.ToTable("Applications");
            e.HasIndex(a => new { a.VacancyID, a.JobSeekerProfileID })
                .IsUnique()
                .HasDatabaseName("UQ_Applications_Vacancy_JobSeeker");
            e.HasIndex(a => new { a.JobSeekerProfileID, a.AppliedAt }).HasDatabaseName("IX_Applications_JobSeeker");
            e.HasIndex(a => new { a.VacancyID, a.ApplicationStatusID }).HasDatabaseName("IX_Applications_Vacancy");
            e.Property(a => a.AppliedAt).HasColumnType("datetime2(0)").HasDefaultValueSql("SYSUTCDATETIME()");
            e.Property(a => a.LastUpdatedAt).HasColumnType("datetime2(0)");

            e.HasOne(a => a.Vacancy)
                .WithMany(v => v.Applications)
                .HasForeignKey(a => a.VacancyID)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Applications_JobVacancies");

            e.HasOne(a => a.JobSeekerProfile)
                .WithMany(s => s.Applications)
                .HasForeignKey(a => a.JobSeekerProfileID)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Applications_JobSeekerProfiles");

            e.HasOne(a => a.ApplicationStatus)
                .WithMany(s => s.Applications)
                .HasForeignKey(a => a.ApplicationStatusID)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Applications_ApplicationStatuses");

            e.HasOne(a => a.CVDocument)
                .WithMany()
                .HasForeignKey(a => a.CVDocumentID)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_Applications_CVDocument");
        });

        modelBuilder.Entity<ApplicationStatusHistory>(e =>
        {
            e.ToTable("ApplicationStatusHistory");
            e.HasIndex(h => new { h.ApplicationID, h.ChangedAt }).HasDatabaseName("IX_ApplicationStatusHistory_Application");
            e.Property(h => h.ChangedAt).HasColumnType("datetime2(0)").HasDefaultValueSql("SYSUTCDATETIME()");

            e.HasOne(h => h.Application)
                .WithMany(a => a.StatusHistory)
                .HasForeignKey(h => h.ApplicationID)
                .OnDelete(DeleteBehavior.Cascade)
                .HasConstraintName("FK_AppStatusHistory_Applications");

            e.HasOne(h => h.ApplicationStatus)
                .WithMany()
                .HasForeignKey(h => h.ApplicationStatusID)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_AppStatusHistory_Statuses");

            e.HasOne(h => h.ChangedByUser)
                .WithMany()
                .HasForeignKey(h => h.ChangedByUserID)
                .OnDelete(DeleteBehavior.Restrict)
                .HasConstraintName("FK_AppStatusHistory_Users");
        });

        modelBuilder.Entity<AuditLog>(e =>
        {
            e.ToTable("AuditLogs");
            e.HasIndex(l => l.CreatedAt).HasDatabaseName("IX_AuditLogs_CreatedAt");
            e.Property(l => l.IPAddress).HasMaxLength(45).IsUnicode(false);
            e.Property(l => l.CreatedAt).HasColumnType("datetime2(0)").HasDefaultValueSql("SYSUTCDATETIME()");
            e.HasOne(l => l.User)
                .WithMany(u => u.AuditLogs)
                .HasForeignKey(l => l.UserID)
                .OnDelete(DeleteBehavior.SetNull)
                .HasConstraintName("FK_AuditLogs_Users");
        });
    }
}
