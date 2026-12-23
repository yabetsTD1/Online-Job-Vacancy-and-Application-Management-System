# JobConnect Database Entity-Relationship (ER) Diagram (3NF)

Normalized **Third Normal Form (3NF)** Microsoft SQL Server schema (14 tables) matching `database/JobConnect.sql` and ASP.NET Core 10 EF Core models.

```mermaid
erDiagram
    Users ||--o{ UserRoles : "has"
    Roles ||--o{ UserRoles : "assigned via"
    Users ||--o| EmployerProfiles : "has profile"
    Users ||--o| JobSeekerProfiles : "has profile"
    Users ||--o{ ApplicationStatusHistory : "changes"
    Users ||--o{ AuditLogs : "records"

    EmployerProfiles ||--o{ JobVacancies : "posts"
    JobCategories ||--o{ JobVacancies : "categorizes"
    EmploymentTypes ||--o{ JobVacancies : "classifies"
    VacancyStatuses ||--o{ JobVacancies : "tracks status"

    JobSeekerProfiles ||--o{ Documents : "uploads"
    JobSeekerProfiles ||--o{ Applications : "submits"
    JobVacancies ||--o{ Applications : "receives"
    ApplicationStatuses ||--o{ Applications : "current status"
    Documents ||--o{ Applications : "CVDocumentID"

    Applications ||--o{ ApplicationStatusHistory : "history"
    ApplicationStatuses ||--o{ ApplicationStatusHistory : "status at change"

    Users {
        int UserID PK
        nvarchar FirstName
        nvarchar LastName
        nvarchar Email UK
        nvarchar PasswordHash
        nvarchar PhoneNumber
        varchar AccountStatus
        datetime2 CreatedAt
        datetime2 UpdatedAt
    }

    Roles {
        int RoleID PK
        varchar RoleName UK
        nvarchar Description
    }

    UserRoles {
        int UserID PK, FK
        int RoleID PK, FK
        datetime2 AssignedAt
    }

    EmployerProfiles {
        int EmployerProfileID PK
        int UserID FK, UK
        nvarchar OrganizationName
        nvarchar Industry
        nvarchar OrganizationDescription
        nvarchar WebsiteURL
        nvarchar OrganizationPhone
        nvarchar OrganizationAddress
        datetime2 CreatedAt
    }

    JobSeekerProfiles {
        int JobSeekerProfileID PK
        int UserID FK, UK
        date DateOfBirth
        nvarchar Gender
        nvarchar Address
        nvarchar ProfessionalSummary
        nvarchar Education
        decimal ExperienceYears
        datetime2 CreatedAt
    }

    JobCategories {
        int CategoryID PK
        nvarchar CategoryName UK
        nvarchar Description
    }

    EmploymentTypes {
        int EmploymentTypeID PK
        nvarchar TypeName UK
    }

    VacancyStatuses {
        int VacancyStatusID PK
        varchar StatusName UK
    }

    JobVacancies {
        int VacancyID PK
        int EmployerProfileID FK
        int CategoryID FK
        int EmploymentTypeID FK
        int VacancyStatusID FK
        nvarchar JobTitle
        nvarchar JobDescription
        nvarchar Requirements
        nvarchar Location
        int NumberOfPositions
        datetime2 PostedAt
        date ApplicationDeadline
        datetime2 UpdatedAt
    }

    Documents {
        int DocumentID PK
        int JobSeekerProfileID FK
        varchar DocumentType
        nvarchar OriginalFileName
        nvarchar StoredFilePath
        nvarchar ContentType
        bigint FileSizeBytes
        datetime2 UploadedAt
    }

    ApplicationStatuses {
        int ApplicationStatusID PK
        varchar StatusName UK
        nvarchar Description
    }

    Applications {
        int ApplicationID PK
        int VacancyID FK
        int JobSeekerProfileID FK
        int ApplicationStatusID FK
        int CVDocumentID FK
        nvarchar CoverLetter
        datetime2 AppliedAt
        datetime2 LastUpdatedAt
    }

    ApplicationStatusHistory {
        int HistoryID PK
        int ApplicationID FK
        int ApplicationStatusID FK
        int ChangedByUserID FK
        datetime2 ChangedAt
        nvarchar Remarks
    }

    AuditLogs {
        bigint AuditLogID PK
        int UserID FK
        nvarchar ActionType
        nvarchar EntityName
        nvarchar EntityID
        nvarchar ActionDetails
        varchar IPAddress
        datetime2 CreatedAt
    }
```
