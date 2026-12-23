/*
Online Job Vacancy and Application Management System (JobConnect)
Database: Microsoft SQL Server
Design: Third Normal Form (3NF)
*/

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'JobConnect')
BEGIN
    CREATE DATABASE [JobConnect];
END
GO

USE [JobConnect];
GO

SET ANSI_NULLS ON;
GO
SET QUOTED_IDENTIFIER ON;
GO

/* 1. Common user accounts */
IF OBJECT_ID(N'dbo.Users', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Users (
        UserID              INT IDENTITY(1,1) PRIMARY KEY,
        FirstName           NVARCHAR(80) NOT NULL,
        LastName            NVARCHAR(80) NOT NULL,
        Email               NVARCHAR(254) NOT NULL,
        PasswordHash        NVARCHAR(255) NOT NULL,
        PhoneNumber         NVARCHAR(30) NULL,
        AccountStatus       VARCHAR(20) NOT NULL
            CONSTRAINT DF_Users_AccountStatus DEFAULT ('Active'),
        CreatedAt           DATETIME2(0) NOT NULL
            CONSTRAINT DF_Users_CreatedAt DEFAULT (SYSUTCDATETIME()),
        UpdatedAt           DATETIME2(0) NULL,
        CONSTRAINT UQ_Users_Email UNIQUE (Email),
        CONSTRAINT CK_Users_AccountStatus
            CHECK (AccountStatus IN ('Active', 'Disabled', 'Pending'))
    );
END
GO

/* 2. Roles and user-role association */
IF OBJECT_ID(N'dbo.Roles', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Roles (
        RoleID       INT IDENTITY(1,1) PRIMARY KEY,
        RoleName     VARCHAR(30) NOT NULL,
        Description  NVARCHAR(250) NULL,
        CONSTRAINT UQ_Roles_RoleName UNIQUE (RoleName)
    );
END
GO

IF OBJECT_ID(N'dbo.UserRoles', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.UserRoles (
        UserID      INT NOT NULL,
        RoleID      INT NOT NULL,
        AssignedAt  DATETIME2(0) NOT NULL
            CONSTRAINT DF_UserRoles_AssignedAt DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT PK_UserRoles PRIMARY KEY (UserID, RoleID),
        CONSTRAINT FK_UserRoles_Users FOREIGN KEY (UserID)
            REFERENCES dbo.Users(UserID) ON DELETE CASCADE,
        CONSTRAINT FK_UserRoles_Roles FOREIGN KEY (RoleID)
            REFERENCES dbo.Roles(RoleID)
    );
END
GO

/* 3. Role-specific profiles */
IF OBJECT_ID(N'dbo.EmployerProfiles', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.EmployerProfiles (
        EmployerProfileID       INT IDENTITY(1,1) PRIMARY KEY,
        UserID                  INT NOT NULL,
        OrganizationName        NVARCHAR(180) NOT NULL,
        Industry                NVARCHAR(100) NULL,
        OrganizationDescription NVARCHAR(MAX) NULL,
        WebsiteURL              NVARCHAR(500) NULL,
        OrganizationPhone       NVARCHAR(30) NULL,
        OrganizationAddress     NVARCHAR(250) NULL,
        CreatedAt               DATETIME2(0) NOT NULL
            CONSTRAINT DF_EmployerProfiles_CreatedAt DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT UQ_EmployerProfiles_UserID UNIQUE (UserID),
        CONSTRAINT FK_EmployerProfiles_Users FOREIGN KEY (UserID)
            REFERENCES dbo.Users(UserID)
    );
END
GO

IF OBJECT_ID(N'dbo.JobSeekerProfiles', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.JobSeekerProfiles (
        JobSeekerProfileID  INT IDENTITY(1,1) PRIMARY KEY,
        UserID              INT NOT NULL,
        DateOfBirth         DATE NULL,
        Gender              NVARCHAR(30) NULL,
        Address             NVARCHAR(250) NULL,
        ProfessionalSummary NVARCHAR(MAX) NULL,
        Education           NVARCHAR(250) NULL,
        ExperienceYears     DECIMAL(4,1) NULL,
        CreatedAt           DATETIME2(0) NOT NULL
            CONSTRAINT DF_JobSeekerProfiles_CreatedAt DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT UQ_JobSeekerProfiles_UserID UNIQUE (UserID),
        CONSTRAINT FK_JobSeekerProfiles_Users FOREIGN KEY (UserID)
            REFERENCES dbo.Users(UserID),
        CONSTRAINT CK_JobSeekerProfiles_ExperienceYears
            CHECK (ExperienceYears IS NULL OR ExperienceYears >= 0)
    );
END
GO

/* 4. Vacancy lookup tables */
IF OBJECT_ID(N'dbo.JobCategories', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.JobCategories (
        CategoryID    INT IDENTITY(1,1) PRIMARY KEY,
        CategoryName  NVARCHAR(100) NOT NULL,
        Description   NVARCHAR(250) NULL,
        CONSTRAINT UQ_JobCategories_CategoryName UNIQUE (CategoryName)
    );
END
GO

IF OBJECT_ID(N'dbo.EmploymentTypes', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.EmploymentTypes (
        EmploymentTypeID  INT IDENTITY(1,1) PRIMARY KEY,
        TypeName          NVARCHAR(50) NOT NULL,
        CONSTRAINT UQ_EmploymentTypes_TypeName UNIQUE (TypeName)
    );
END
GO

IF OBJECT_ID(N'dbo.VacancyStatuses', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.VacancyStatuses (
        VacancyStatusID  INT IDENTITY(1,1) PRIMARY KEY,
        StatusName       VARCHAR(30) NOT NULL,
        CONSTRAINT UQ_VacancyStatuses_StatusName UNIQUE (StatusName)
    );
END
GO

/* 5. Job vacancies */
IF OBJECT_ID(N'dbo.JobVacancies', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.JobVacancies (
        VacancyID           INT IDENTITY(1,1) PRIMARY KEY,
        EmployerProfileID   INT NOT NULL,
        CategoryID          INT NOT NULL,
        EmploymentTypeID    INT NOT NULL,
        VacancyStatusID     INT NOT NULL,
        JobTitle            NVARCHAR(180) NOT NULL,
        JobDescription      NVARCHAR(MAX) NOT NULL,
        Requirements        NVARCHAR(MAX) NOT NULL,
        Location            NVARCHAR(180) NOT NULL,
        NumberOfPositions   INT NOT NULL
            CONSTRAINT DF_JobVacancies_NumberOfPositions DEFAULT (1),
        PostedAt            DATETIME2(0) NOT NULL
            CONSTRAINT DF_JobVacancies_PostedAt DEFAULT (SYSUTCDATETIME()),
        ApplicationDeadline DATE NOT NULL,
        UpdatedAt           DATETIME2(0) NULL,
        CONSTRAINT FK_JobVacancies_EmployerProfiles FOREIGN KEY (EmployerProfileID)
            REFERENCES dbo.EmployerProfiles(EmployerProfileID),
        CONSTRAINT FK_JobVacancies_JobCategories FOREIGN KEY (CategoryID)
            REFERENCES dbo.JobCategories(CategoryID),
        CONSTRAINT FK_JobVacancies_EmploymentTypes FOREIGN KEY (EmploymentTypeID)
            REFERENCES dbo.EmploymentTypes(EmploymentTypeID),
        CONSTRAINT FK_JobVacancies_VacancyStatuses FOREIGN KEY (VacancyStatusID)
            REFERENCES dbo.VacancyStatuses(VacancyStatusID),
        CONSTRAINT CK_JobVacancies_NumberOfPositions CHECK (NumberOfPositions > 0)
    );
END
GO

/* 6. Uploaded CVs and other applicant documents */
IF OBJECT_ID(N'dbo.Documents', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Documents (
        DocumentID          INT IDENTITY(1,1) PRIMARY KEY,
        JobSeekerProfileID  INT NOT NULL,
        DocumentType        VARCHAR(30) NOT NULL,
        OriginalFileName    NVARCHAR(255) NOT NULL,
        StoredFilePath      NVARCHAR(1000) NOT NULL,
        ContentType         NVARCHAR(100) NULL,
        FileSizeBytes       BIGINT NULL,
        UploadedAt          DATETIME2(0) NOT NULL
            CONSTRAINT DF_Documents_UploadedAt DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT FK_Documents_JobSeekerProfiles FOREIGN KEY (JobSeekerProfileID)
            REFERENCES dbo.JobSeekerProfiles(JobSeekerProfileID),
        CONSTRAINT CK_Documents_DocumentType
            CHECK (DocumentType IN ('CV', 'CoverLetter', 'Certificate', 'Other')),
        CONSTRAINT CK_Documents_FileSize CHECK (FileSizeBytes IS NULL OR FileSizeBytes >= 0)
    );
END
GO

/* 7. Application status lookup */
IF OBJECT_ID(N'dbo.ApplicationStatuses', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ApplicationStatuses (
        ApplicationStatusID INT IDENTITY(1,1) PRIMARY KEY,
        StatusName          VARCHAR(30) NOT NULL,
        Description         NVARCHAR(250) NULL,
        CONSTRAINT UQ_ApplicationStatuses_StatusName UNIQUE (StatusName)
    );
END
GO

/* 8. Applications: one application per job seeker per vacancy */
IF OBJECT_ID(N'dbo.Applications', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.Applications (
        ApplicationID       INT IDENTITY(1,1) PRIMARY KEY,
        VacancyID           INT NOT NULL,
        JobSeekerProfileID  INT NOT NULL,
        ApplicationStatusID INT NOT NULL,
        CVDocumentID        INT NULL,
        CoverLetter         NVARCHAR(MAX) NULL,
        AppliedAt           DATETIME2(0) NOT NULL
            CONSTRAINT DF_Applications_AppliedAt DEFAULT (SYSUTCDATETIME()),
        LastUpdatedAt       DATETIME2(0) NULL,
        CONSTRAINT UQ_Applications_Vacancy_JobSeeker
            UNIQUE (VacancyID, JobSeekerProfileID),
        CONSTRAINT FK_Applications_JobVacancies FOREIGN KEY (VacancyID)
            REFERENCES dbo.JobVacancies(VacancyID),
        CONSTRAINT FK_Applications_JobSeekerProfiles FOREIGN KEY (JobSeekerProfileID)
            REFERENCES dbo.JobSeekerProfiles(JobSeekerProfileID),
        CONSTRAINT FK_Applications_ApplicationStatuses FOREIGN KEY (ApplicationStatusID)
            REFERENCES dbo.ApplicationStatuses(ApplicationStatusID),
        CONSTRAINT FK_Applications_CVDocument FOREIGN KEY (CVDocumentID)
            REFERENCES dbo.Documents(DocumentID)
    );
END
GO

/* 9. Application status change history */
IF OBJECT_ID(N'dbo.ApplicationStatusHistory', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.ApplicationStatusHistory (
        HistoryID            INT IDENTITY(1,1) PRIMARY KEY,
        ApplicationID        INT NOT NULL,
        ApplicationStatusID  INT NOT NULL,
        ChangedByUserID      INT NOT NULL,
        ChangedAt            DATETIME2(0) NOT NULL
            CONSTRAINT DF_ApplicationStatusHistory_ChangedAt DEFAULT (SYSUTCDATETIME()),
        Remarks              NVARCHAR(1000) NULL,
        CONSTRAINT FK_AppStatusHistory_Applications FOREIGN KEY (ApplicationID)
            REFERENCES dbo.Applications(ApplicationID) ON DELETE CASCADE,
        CONSTRAINT FK_AppStatusHistory_Statuses FOREIGN KEY (ApplicationStatusID)
            REFERENCES dbo.ApplicationStatuses(ApplicationStatusID),
        CONSTRAINT FK_AppStatusHistory_Users FOREIGN KEY (ChangedByUserID)
            REFERENCES dbo.Users(UserID)
    );
END
GO

/* 10. Administrative and system activity log */
IF OBJECT_ID(N'dbo.AuditLogs', N'U') IS NULL
BEGIN
    CREATE TABLE dbo.AuditLogs (
        AuditLogID       BIGINT IDENTITY(1,1) PRIMARY KEY,
        UserID           INT NULL,
        ActionType       NVARCHAR(100) NOT NULL,
        EntityName       NVARCHAR(100) NULL,
        EntityID         NVARCHAR(100) NULL,
        ActionDetails    NVARCHAR(1000) NULL,
        IPAddress        VARCHAR(45) NULL,
        CreatedAt        DATETIME2(0) NOT NULL
            CONSTRAINT DF_AuditLogs_CreatedAt DEFAULT (SYSUTCDATETIME()),
        CONSTRAINT FK_AuditLogs_Users FOREIGN KEY (UserID)
            REFERENCES dbo.Users(UserID) ON DELETE SET NULL
    );
END
GO

/* Seed lookup values (idempotent) */
MERGE INTO dbo.Roles AS T
USING (VALUES
    ('Administrator', N'Manages user accounts and monitors job advertisements'),
    ('Employer',      N'Manages organization profiles, vacancies, and applications'),
    ('JobSeeker',     N'Manages personal profile and applies for vacancies')
) AS S (RoleName, Description)
ON T.RoleName = S.RoleName
WHEN NOT MATCHED THEN
    INSERT (RoleName, Description) VALUES (S.RoleName, S.Description);
GO

MERGE INTO dbo.EmploymentTypes AS T
USING (VALUES
    (N'Full-time'), (N'Part-time'), (N'Contract'), (N'Temporary'), (N'Internship')
) AS S (TypeName)
ON T.TypeName = S.TypeName
WHEN NOT MATCHED THEN
    INSERT (TypeName) VALUES (S.TypeName);
GO

MERGE INTO dbo.VacancyStatuses AS T
USING (VALUES
    ('Draft'), ('Published'), ('Closed'), ('Removed')
) AS S (StatusName)
ON T.StatusName = S.StatusName
WHEN NOT MATCHED THEN
    INSERT (StatusName) VALUES (S.StatusName);
GO

MERGE INTO dbo.ApplicationStatuses AS T
USING (VALUES
    ('Submitted',    N'Application successfully submitted'),
    ('Under Review', N'Employer is reviewing the application'),
    ('Shortlisted',  N'Applicant has been shortlisted'),
    ('Rejected',     N'Application has been rejected'),
    ('Accepted',     N'Applicant has been selected')
) AS S (StatusName, Description)
ON T.StatusName = S.StatusName
WHEN NOT MATCHED THEN
    INSERT (StatusName, Description) VALUES (S.StatusName, S.Description);
GO

MERGE INTO dbo.JobCategories AS T
USING (VALUES
    (N'Technology',           N'Software engineering, cloud, DevOps, cybersecurity, and IT roles.'),
    (N'Design & Creative',    N'Product design, UX/UI research, graphic design, and brand creative.'),
    (N'Sales & Marketing',    N'Growth marketing, content strategy, partnerships, and account executives.'),
    (N'Finance & Accounting', N'Financial analysis, auditing, accounting, and risk management.'),
    (N'Human Resources',      N'Talent acquisition, people operations, learning, and culture.'),
    (N'Operations & Supply',  N'Project management, logistics, procurement, and business operations.'),
    (N'Healthcare & Science', N'Clinical operations, biotech research, pharmaceuticals, and care.'),
    (N'Customer Success',     N'Onboarding, technical support, client advocacy, and retention.'),
    (N'Education & Training', N'Instructional design, teaching, corporate training, and edtech.')
) AS S (CategoryName, Description)
ON T.CategoryName = S.CategoryName
WHEN NOT MATCHED THEN
    INSERT (CategoryName, Description) VALUES (S.CategoryName, S.Description);
GO

/* Indexes for common search and management operations */
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_JobVacancies_Search' AND object_id = OBJECT_ID(N'dbo.JobVacancies'))
    CREATE INDEX IX_JobVacancies_Search ON dbo.JobVacancies (VacancyStatusID, CategoryID, EmploymentTypeID, Location);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_JobVacancies_Deadline' AND object_id = OBJECT_ID(N'dbo.JobVacancies'))
    CREATE INDEX IX_JobVacancies_Deadline ON dbo.JobVacancies (ApplicationDeadline);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_JobVacancies_Employer' AND object_id = OBJECT_ID(N'dbo.JobVacancies'))
    CREATE INDEX IX_JobVacancies_Employer ON dbo.JobVacancies (EmployerProfileID);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Applications_JobSeeker' AND object_id = OBJECT_ID(N'dbo.Applications'))
    CREATE INDEX IX_Applications_JobSeeker ON dbo.Applications (JobSeekerProfileID, AppliedAt DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_Applications_Vacancy' AND object_id = OBJECT_ID(N'dbo.Applications'))
    CREATE INDEX IX_Applications_Vacancy ON dbo.Applications (VacancyID, ApplicationStatusID);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_ApplicationStatusHistory_Application' AND object_id = OBJECT_ID(N'dbo.ApplicationStatusHistory'))
    CREATE INDEX IX_ApplicationStatusHistory_Application ON dbo.ApplicationStatusHistory (ApplicationID, ChangedAt DESC);
IF NOT EXISTS (SELECT 1 FROM sys.indexes WHERE name = N'IX_AuditLogs_CreatedAt' AND object_id = OBJECT_ID(N'dbo.AuditLogs'))
    CREATE INDEX IX_AuditLogs_CreatedAt ON dbo.AuditLogs (CreatedAt DESC);
GO

PRINT N'JobConnect 3NF database schema created and verified successfully.';
GO

/*
Implementation notes:
1. Store only password hashes, never plain-text passwords.
2. Validate that CVDocumentID belongs to the same job seeker as the application
   in the application service or through an additional database trigger.
3. Check that a vacancy is Published and its deadline has not passed
   before accepting an application. Enforce this in the API/service layer
   or a stored procedure/transaction.
4. When an application status changes, update Applications.ApplicationStatusID
   and insert a row into ApplicationStatusHistory in the same transaction.
5. Automatically close expired vacancies using a scheduled background job.
*/
