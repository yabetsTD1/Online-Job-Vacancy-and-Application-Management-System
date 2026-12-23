using JobConnect.API.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;

namespace JobConnect.API.Data;

public static class DatabaseSeeder
{
    public static async Task SeedAsync(
        JobConnectDbContext db,
        IConfiguration configuration,
        IWebHostEnvironment env,
        ILogger logger)
    {
        // 1. Seed Roles
        var roleSeed = new (string Name, string Desc)[]
        {
            (RoleNames.Administrator, "Manages user accounts and monitors job advertisements"),
            (RoleNames.Employer, "Manages organization profiles, vacancies, and applications"),
            (RoleNames.JobSeeker, "Manages personal profile and applies for vacancies")
        };
        var existingRoles = await db.Roles.Select(r => r.RoleName).ToHashSetAsync();
        foreach (var (name, desc) in roleSeed)
            if (!existingRoles.Contains(name))
                db.Roles.Add(new Role { RoleName = name, Description = desc });
        await db.SaveChangesAsync();

        // 2. Seed EmploymentTypes
        string[] empTypes = ["Full-time", "Part-time", "Contract", "Temporary", "Internship"];
        var existingTypes = await db.EmploymentTypes.Select(t => t.TypeName).ToHashSetAsync();
        foreach (var t in empTypes)
            if (!existingTypes.Contains(t))
                db.EmploymentTypes.Add(new EmploymentType { TypeName = t });
        await db.SaveChangesAsync();

        // 3. Seed VacancyStatuses
        var existingVacStatuses = await db.VacancyStatuses.Select(s => s.StatusName).ToHashSetAsync();
        foreach (var s in VacancyStatusNames.All)
            if (!existingVacStatuses.Contains(s))
                db.VacancyStatuses.Add(new VacancyStatus { StatusName = s });
        await db.SaveChangesAsync();

        // 4. Seed ApplicationStatuses
        var appStatusSeed = new (string Name, string Desc)[]
        {
            (ApplicationStatusNames.Submitted, "Application successfully submitted"),
            (ApplicationStatusNames.UnderReview, "Employer is reviewing the application"),
            (ApplicationStatusNames.Shortlisted, "Applicant has been shortlisted"),
            (ApplicationStatusNames.Rejected, "Application has been rejected"),
            (ApplicationStatusNames.Accepted, "Applicant has been selected")
        };
        var existingAppStatuses = await db.ApplicationStatuses.Select(s => s.StatusName).ToHashSetAsync();
        foreach (var (name, desc) in appStatusSeed)
            if (!existingAppStatuses.Contains(name))
                db.ApplicationStatuses.Add(new ApplicationStatus { StatusName = name, Description = desc });
        await db.SaveChangesAsync();

        // 5. Seed JobCategories
        var categorySeed = new (string Name, string Desc)[]
        {
            ("Technology", "Software engineering, cloud, DevOps, cybersecurity, and IT roles."),
            ("Design & Creative", "Product design, UX/UI research, graphic design, and brand creative."),
            ("Sales & Marketing", "Growth marketing, content strategy, partnerships, and account executives."),
            ("Finance & Accounting", "Financial analysis, auditing, accounting, and risk management."),
            ("Human Resources", "Talent acquisition, people operations, learning, and culture."),
            ("Operations & Supply", "Project management, logistics, procurement, and business operations."),
            ("Healthcare & Science", "Clinical operations, biotech research, pharmaceuticals, and care."),
            ("Customer Success", "Onboarding, technical support, client advocacy, and retention."),
            ("Education & Training", "Instructional design, teaching, corporate training, and edtech.")
        };
        var existingCats = await db.JobCategories.Select(c => c.CategoryName).ToHashSetAsync();
        foreach (var (name, desc) in categorySeed)
            if (!existingCats.Contains(name))
                db.JobCategories.Add(new JobCategory { CategoryName = name, Description = desc });
        await db.SaveChangesAsync();

        var hasher = new PasswordHasher<User>();
        var roles = await db.Roles.ToDictionaryAsync(r => r.RoleName, r => r.RoleID);

        // 6. Optional env-var Administrator initialization
        var adminEmail = Environment.GetEnvironmentVariable("ADMIN_EMAIL") ?? configuration["Seed:AdminEmail"];
        var adminPassword = Environment.GetEnvironmentVariable("ADMIN_PASSWORD") ?? configuration["Seed:AdminPassword"];
        if (!string.IsNullOrWhiteSpace(adminEmail) && !string.IsNullOrWhiteSpace(adminPassword))
        {
            var normalized = adminEmail.Trim().ToLowerInvariant();
            if (!await db.Users.AnyAsync(u => u.Email == normalized))
            {
                var admin = new User
                {
                    FirstName = "System",
                    LastName = "Administrator",
                    Email = normalized,
                    PhoneNumber = "+1-555-0100",
                    AccountStatus = AccountStatuses.Active
                };
                admin.PasswordHash = hasher.HashPassword(admin, adminPassword);
                db.Users.Add(admin);
                await db.SaveChangesAsync();
                db.UserRoles.Add(new UserRole { UserID = admin.UserID, RoleID = roles[RoleNames.Administrator] });
                db.AuditLogs.Add(new AuditLog
                {
                    UserID = admin.UserID,
                    ActionType = "ADMIN_INITIALIZED",
                    EntityName = "User",
                    EntityID = admin.UserID.ToString(),
                    ActionDetails = $"Administrator '{normalized}' initialized securely."
                });
                await db.SaveChangesAsync();
            }
        }

        // 7. Development demo seed data
        if (!env.IsDevelopment() || !configuration.GetValue("Seed:EnableDemoData", false))
            return;

        if (await db.EmployerProfiles.AnyAsync())
            return;

        var demoPassword = Environment.GetEnvironmentVariable("DEMO_SEED_PASSWORD") ?? "JobConnect@2026!";

        var demoAdmin = await db.UserRoles
            .Where(ur => ur.Role.RoleName == RoleNames.Administrator)
            .Select(ur => ur.User)
            .FirstOrDefaultAsync();

        if (demoAdmin is null)
        {
            demoAdmin = new User
            {
                FirstName = "Olivia",
                LastName = "Adams",
                Email = "admin@jobconnect.local",
                PhoneNumber = "+1-555-0199",
                AccountStatus = AccountStatuses.Active
            };
            demoAdmin.PasswordHash = hasher.HashPassword(demoAdmin, demoPassword);
            db.Users.Add(demoAdmin);
            await db.SaveChangesAsync();
            db.UserRoles.Add(new UserRole { UserID = demoAdmin.UserID, RoleID = roles[RoleNames.Administrator] });
            await db.SaveChangesAsync();
        }

        // 3 Employers
        var empSeed = new[]
        {
            new { Email = "talent@northstarlabs.local", First = "Marcus", Last = "Reed", Phone = "+1-555-0201", Org = "Northstar Labs", Industry = "Cloud Software", Desc = "Building resilient developer infrastructure and collaborative productivity platforms.", Web = "https://northstarlabs.example.com", Addr = "450 Market St, San Francisco, CA" },
            new { Email = "careers@cloudframe.local", First = "Priya", Last = "Nair", Phone = "+1-555-0202", Org = "Cloudframe Technologies", Industry = "Enterprise SaaS", Desc = "Data governance and workflow automation tools for modern operations teams.", Web = "https://cloudframe.example.com", Addr = "100 Congress Ave, Austin, TX" },
            new { Email = "hr@brightpath.local", First = "Daniel", Last = "Okafor", Phone = "+1-555-0203", Org = "BrightPath Media", Industry = "Design & Marketing", Desc = "Digital product studio crafting accessible, high-converting web experiences.", Web = "https://brightpath.example.com", Addr = "22 Bishopsgate, London, UK" }
        };

        var employerProfiles = new List<EmployerProfile>();
        foreach (var emp in empSeed)
        {
            var u = new User
            {
                FirstName = emp.First, LastName = emp.Last, Email = emp.Email,
                PhoneNumber = emp.Phone, AccountStatus = AccountStatuses.Active
            };
            u.PasswordHash = hasher.HashPassword(u, demoPassword);
            db.Users.Add(u);
            await db.SaveChangesAsync();
            db.UserRoles.Add(new UserRole { UserID = u.UserID, RoleID = roles[RoleNames.Employer] });

            var p = new EmployerProfile
            {
                UserID = u.UserID, OrganizationName = emp.Org, Industry = emp.Industry,
                OrganizationDescription = emp.Desc, WebsiteURL = emp.Web,
                OrganizationPhone = emp.Phone, OrganizationAddress = emp.Addr
            };
            db.EmployerProfiles.Add(p);
            await db.SaveChangesAsync();
            employerProfiles.Add(p);
        }

        // 5 Job Seekers
        var seekerSeed = new[]
        {
            new { Email = "maya.chen@seeker.local", First = "Maya", Last = "Chen", Phone = "+1-555-0301", Gender = "Female", Addr = "San Francisco, CA", Edu = "B.Sc. Computer Science", Exp = 6.0m, Summary = "Senior full-stack engineer with 6 years building React and .NET cloud platforms." },
            new { Email = "liam.brooks@seeker.local", First = "Liam", Last = "Brooks", Phone = "+1-555-0302", Gender = "Male", Addr = "Austin, TX", Edu = "B.A. Interaction Design", Exp = 4.0m, Summary = "Product designer specializing in accessible design systems and B2B workflow UX." },
            new { Email = "sara.ahmed@seeker.local", First = "Sara", Last = "Ahmed", Phone = "+1-555-0303", Gender = "Female", Addr = "Remote", Edu = "M.Sc. Digital Marketing", Exp = 5.0m, Summary = "Growth marketer focused on product-led acquisition, SEO, and lifecycle analytics." },
            new { Email = "noah.patel@seeker.local", First = "Noah", Last = "Patel", Phone = "+1-555-0304", Gender = "Male", Addr = "London, UK", Edu = "B.Sc. Finance & Accounting", Exp = 3.5m, Summary = "Financial analyst experienced in SaaS forecasting, FP&A modeling, and board reporting." },
            new { Email = "chloe.kim@seeker.local", First = "Chloe", Last = "Kim", Phone = "+1-555-0305", Gender = "Female", Addr = "New York, NY", Edu = "B.Sc. Software Engineering", Exp = 1.0m, Summary = "Graduate engineer passionate about backend APIs, SQL Server, and DevOps." }
        };

        var seekerProfiles = new List<JobSeekerProfile>();
        foreach (var sk in seekerSeed)
        {
            var u = new User
            {
                FirstName = sk.First, LastName = sk.Last, Email = sk.Email,
                PhoneNumber = sk.Phone, AccountStatus = AccountStatuses.Active
            };
            u.PasswordHash = hasher.HashPassword(u, demoPassword);
            db.Users.Add(u);
            await db.SaveChangesAsync();
            db.UserRoles.Add(new UserRole { UserID = u.UserID, RoleID = roles[RoleNames.JobSeeker] });

            var p = new JobSeekerProfile
            {
                UserID = u.UserID, Gender = sk.Gender, Address = sk.Addr,
                Education = sk.Edu, ExperienceYears = sk.Exp, ProfessionalSummary = sk.Summary
            };
            db.JobSeekerProfiles.Add(p);
            await db.SaveChangesAsync();
            seekerProfiles.Add(p);
        }

        // Lookups for vacancies & applications
        var cats = await db.JobCategories.ToDictionaryAsync(c => c.CategoryName, c => c.CategoryID);
        var types = await db.EmploymentTypes.ToDictionaryAsync(t => t.TypeName, t => t.EmploymentTypeID);
        var vacStatuses = await db.VacancyStatuses.ToDictionaryAsync(s => s.StatusName, s => s.VacancyStatusID);
        var appStatuses = await db.ApplicationStatuses.ToDictionaryAsync(s => s.StatusName, s => s.ApplicationStatusID);
        var today = DateOnly.FromDateTime(DateTime.UtcNow);
        var now = DateTime.UtcNow;

        var vacancies = new List<JobVacancy>
        {
            new() { EmployerProfileID = employerProfiles[0].EmployerProfileID, CategoryID = cats["Technology"], EmploymentTypeID = types["Full-time"], VacancyStatusID = vacStatuses["Published"], JobTitle = "Senior Full-Stack Engineer (.NET & React)", JobDescription = "Lead end-to-end delivery of scalable recruitment workflows across ASP.NET Core 10 APIs and React frontends.", Requirements = "• 4+ years C#, ASP.NET Core, React\n• SQL Server 3NF schema & query tuning\n• JWT auth & automated testing", Location = "San Francisco, CA (Hybrid)", NumberOfPositions = 2, ApplicationDeadline = today.AddDays(30), PostedAt = now.AddDays(-6) },
            new() { EmployerProfileID = employerProfiles[0].EmployerProfileID, CategoryID = cats["Technology"], EmploymentTypeID = types["Full-time"], VacancyStatusID = vacStatuses["Published"], JobTitle = "Backend Cloud Engineer (C# / Azure)", JobDescription = "Design resilient microservices, background workers, and CI/CD pipelines for our platform team.", Requirements = "• 3+ years C# backend engineering\n• Experience with relational databases and structured logging", Location = "Remote", NumberOfPositions = 1, ApplicationDeadline = today.AddDays(24), PostedAt = now.AddDays(-5) },
            new() { EmployerProfileID = employerProfiles[2].EmployerProfileID, CategoryID = cats["Design & Creative"], EmploymentTypeID = types["Full-time"], VacancyStatusID = vacStatuses["Published"], JobTitle = "Senior Product Designer", JobDescription = "Shape the end-to-end experience for web applications and maintain our multi-brand Figma design system.", Requirements = "• 4+ years product design portfolio\n• Mastery of Figma auto-layout and accessibility", Location = "London, UK (Hybrid)", NumberOfPositions = 1, ApplicationDeadline = today.AddDays(21), PostedAt = now.AddDays(-4) },
            new() { EmployerProfileID = employerProfiles[2].EmployerProfileID, CategoryID = cats["Sales & Marketing"], EmploymentTypeID = types["Full-time"], VacancyStatusID = vacStatuses["Published"], JobTitle = "Growth Marketing Manager", JobDescription = "Own full-funnel B2B demand generation spanning organic search, paid campaigns, and lifecycle email.", Requirements = "• 3+ years SaaS growth marketing\n• Proficiency in GA4 and HubSpot", Location = "Remote", NumberOfPositions = 1, ApplicationDeadline = today.AddDays(18), PostedAt = now.AddDays(-3) },
            new() { EmployerProfileID = employerProfiles[1].EmployerProfileID, CategoryID = cats["Finance & Accounting"], EmploymentTypeID = types["Full-time"], VacancyStatusID = vacStatuses["Published"], JobTitle = "Financial Analyst (FP&A)", JobDescription = "Partner with leadership on budgeting, variance analysis, and board-level SaaS KPI reporting.", Requirements = "• 2+ years FP&A or corporate finance\n• Advanced Excel and SQL/BI skills", Location = "Austin, TX", NumberOfPositions = 1, ApplicationDeadline = today.AddDays(28), PostedAt = now.AddDays(-8) },
            new() { EmployerProfileID = employerProfiles[1].EmployerProfileID, CategoryID = cats["Operations & Supply"], EmploymentTypeID = types["Contract"], VacancyStatusID = vacStatuses["Published"], JobTitle = "Technical Project Manager", JobDescription = "Coordinate enterprise rollouts, sprint delivery timelines, and cross-team dependencies.", Requirements = "• 3+ years delivering SaaS implementations\n• Agile & Azure DevOps experience", Location = "Austin, TX (Hybrid)", NumberOfPositions = 1, ApplicationDeadline = today.AddDays(15), PostedAt = now.AddDays(-2) },
            new() { EmployerProfileID = employerProfiles[0].EmployerProfileID, CategoryID = cats["Technology"], EmploymentTypeID = types["Internship"], VacancyStatusID = vacStatuses["Published"], JobTitle = "Software Engineering Intern", JobDescription = "Paid 12-week internship shipping real production features alongside senior engineers.", Requirements = "• Enrolled in CS or related program\n• Familiarity with Git, JavaScript, or C#", Location = "San Francisco, CA", NumberOfPositions = 3, ApplicationDeadline = today.AddDays(40), PostedAt = now.AddDays(-1) },
            new() { EmployerProfileID = employerProfiles[1].EmployerProfileID, CategoryID = cats["Customer Success"], EmploymentTypeID = types["Part-time"], VacancyStatusID = vacStatuses["Published"], JobTitle = "Customer Success Specialist", JobDescription = "Guide mid-market customers from onboarding through renewal while championing feedback.", Requirements = "• 2+ years B2B customer success\n• Clear written and verbal communication", Location = "Remote", NumberOfPositions = 2, ApplicationDeadline = today.AddDays(22), PostedAt = now.AddDays(-3) },
            new() { EmployerProfileID = employerProfiles[2].EmployerProfileID, CategoryID = cats["Human Resources"], EmploymentTypeID = types["Temporary"], VacancyStatusID = vacStatuses["Draft"], JobTitle = "Talent Acquisition Partner", JobDescription = "Source, evaluate, and close top design and engineering talent while elevating candidate experience.", Requirements = "• 2+ years technical recruiting\n• ATS pipeline management", Location = "London, UK", NumberOfPositions = 1, ApplicationDeadline = today.AddDays(35), PostedAt = now.AddDays(-1) },
            new() { EmployerProfileID = employerProfiles[0].EmployerProfileID, CategoryID = cats["Education & Training"], EmploymentTypeID = types["Full-time"], VacancyStatusID = vacStatuses["Closed"], JobTitle = "Developer Enablement Instructor", JobDescription = "Design hands-on workshops and onboarding curricula for enterprise engineering adopters.", Requirements = "• Software engineering teaching experience\n• Strong technical writing portfolio", Location = "San Francisco, CA", NumberOfPositions = 1, ApplicationDeadline = today.AddDays(-5), PostedAt = now.AddDays(-35) }
        };

        db.JobVacancies.AddRange(vacancies);
        await db.SaveChangesAsync();

        var sampleApps = new[]
        {
            (Vac: vacancies[0], Seeker: seekerProfiles[0], Status: ApplicationStatusNames.Shortlisted, Letter: "I have built high-scale .NET and React platforms for 6 years and would love to lead delivery at Northstar Labs."),
            (Vac: vacancies[2], Seeker: seekerProfiles[1], Status: ApplicationStatusNames.UnderReview, Letter: "Excited to bring my B2B design systems expertise to BrightPath Media."),
            (Vac: vacancies[3], Seeker: seekerProfiles[2], Status: ApplicationStatusNames.Submitted, Letter: "My growth campaigns scaled organic signups by 3x in my previous role."),
            (Vac: vacancies[4], Seeker: seekerProfiles[3], Status: ApplicationStatusNames.Accepted, Letter: "I specialize in SaaS FP&A forecasting and board-ready financial reporting."),
            (Vac: vacancies[6], Seeker: seekerProfiles[4], Status: ApplicationStatusNames.Shortlisted, Letter: "Eager to contribute to production .NET APIs and learn from Northstar engineers.")
        };

        foreach (var item in sampleApps)
        {
            var app = new Application
            {
                VacancyID = item.Vac.VacancyID,
                JobSeekerProfileID = item.Seeker.JobSeekerProfileID,
                ApplicationStatusID = appStatuses[item.Status],
                CoverLetter = item.Letter,
                AppliedAt = now.AddDays(-2),
                LastUpdatedAt = now.AddDays(-1)
            };
            db.Applications.Add(app);
            await db.SaveChangesAsync();

            db.ApplicationStatusHistory.Add(new ApplicationStatusHistory
            {
                ApplicationID = app.ApplicationID,
                ApplicationStatusID = appStatuses[ApplicationStatusNames.Submitted],
                ChangedByUserID = item.Seeker.UserID,
                Remarks = "Application submitted.",
                ChangedAt = now.AddDays(-2)
            });
            if (item.Status != ApplicationStatusNames.Submitted)
            {
                var empUserId = employerProfiles.First(e => e.EmployerProfileID == item.Vac.EmployerProfileID).UserID;
                db.ApplicationStatusHistory.Add(new ApplicationStatusHistory
                {
                    ApplicationID = app.ApplicationID,
                    ApplicationStatusID = appStatuses[item.Status],
                    ChangedByUserID = empUserId,
                    Remarks = $"Application moved to {item.Status}.",
                    ChangedAt = now.AddDays(-1)
                });
            }
        }

        db.AuditLogs.Add(new AuditLog
        {
            UserID = demoAdmin.UserID,
            ActionType = "SYSTEM_SEEDED",
            EntityName = "System",
            ActionDetails = "3NF development seed data initialized (3 Employers, 5 JobSeekers, 10 JobVacancies)."
        });
        await db.SaveChangesAsync();
        logger.LogInformation("3NF development seed data initialized.");
    }
}
