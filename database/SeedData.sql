/* ============================================================================
   JobConnect – Lookup Seed Verification Script (3NF Schema)
   ----------------------------------------------------------------------------
   NOTE:
   - Core lookups (Roles, EmploymentTypes, VacancyStatuses, ApplicationStatuses,
     JobCategories) are seeded idempotently by database/JobConnect.sql and by
     backend/Data/DatabaseSeeder.cs.
   - To create hashed demo accounts (1 Administrator, 3 Employers, 5 JobSeekers,
     10 JobVacancies, sample Applications, ApplicationStatusHistory, AuditLogs),
     start the ASP.NET Core 10 API in Development mode with
     `Seed:EnableDemoData = true`.
   ============================================================================ */

USE [JobConnect];
GO

SELECT 'Roles' AS TableName, COUNT(*) AS RowCount FROM dbo.Roles
UNION ALL SELECT 'EmploymentTypes', COUNT(*) FROM dbo.EmploymentTypes
UNION ALL SELECT 'VacancyStatuses', COUNT(*) FROM dbo.VacancyStatuses
UNION ALL SELECT 'ApplicationStatuses', COUNT(*) FROM dbo.ApplicationStatuses
UNION ALL SELECT 'JobCategories', COUNT(*) FROM dbo.JobCategories;
GO
