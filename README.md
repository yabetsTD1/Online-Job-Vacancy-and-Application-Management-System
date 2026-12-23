# JobConnect – Online Job Vacancy and Application Management System

JobConnect is a full-stack recruitment and applicant tracking platform built with **React (Vite + Tailwind CSS)**, **ASP.NET Core 10 Web API**, **Entity Framework Core**, and **Microsoft SQL Server**.

> **Design Note**: The public Figma Make frame (`JobConnect Recruitment Platform – Public website`, `1280 × 1080`) was inspected for the top navigation bar, royal-blue (`#2563EB`) color system, typography (`Inter`), hero composite search bar, floating badges (`Verified employers`, `Application submitted`), trusted teams strip, and `Popular job categories` grid. Because interactive prototype screens and internal dashboards required Figma login, the Admin, Employer, and Job Seeker portal interfaces were designed consistently using the exact same JobConnect visual language.

---

## 1. Tech Stack

- **Frontend**: React 19, Vite 6, React Router 7, Axios, Tailwind CSS 3, Lucide React, Recharts, React Hot Toast
- **Backend**: ASP.NET Core 10 Web API (C#), Entity Framework Core 10, JWT Bearer Authentication, Role-Based Authorization, Swagger / OpenAPI, ASP.NET Core Identity `PasswordHasher<User>`
- **Database**: Microsoft SQL Server (compatible with SQL Server Management Studio)
- **Testing**: xUnit + EF Core InMemory provider (business-rule tests)

---

## 2. Project Structure

```text
JobConnect/
├── frontend/                  # React + Vite + Tailwind CSS client
│   ├── src/
│   │   ├── components/        # Reusable UI primitives & JobCard
│   │   ├── context/           # AuthContext & role helpers
│   │   ├── layouts/           # PublicLayout & DashboardLayout
│   │   ├── pages/
│   │   │   ├── auth/          # Login, Register
│   │   │   ├── admin/         # Dashboard, Users, User Detail, Jobs, Logs, Profile
│   │   │   ├── employer/      # Dashboard, Profile, Vacancies, Applicants, Stats
│   │   │   └── seeker/        # Dashboard, Profile, Documents, Apply, Applications
│   │   ├── routes/            # ProtectedRoute
│   │   └── services/          # Axios API client & authorized file download helper
│   ├── .env.example
│   └── package.json
├── backend/                   # ASP.NET Core 10 Web API
│   ├── Controllers/           # Auth, Categories, Jobs, Employer, Seeker, Documents, Applications, Admin
│   ├── Data/                  # JobConnectDbContext & DatabaseSeeder
│   ├── DTOs/                  # Request & response DTOs
│   ├── Helpers/               # ClaimsPrincipal extensions
│   ├── Middleware/            # Global exception handling & active-user enforcement
│   ├── Migrations/            # EF Core SQL Server migrations (InitialCreate)
│   ├── Models/                # 14 relational entity models & constants
│   ├── Services/              # JwtService, FileStorageService, ActivityLogService
│   ├── Uploads/               # Private server-side storage (excluded from Git)
│   ├── Program.cs
│   ├── appsettings.json
│   ├── appsettings.Development.json
│   └── JobConnect.API.csproj
├── database/
│   ├── JobConnect.sql         # Complete SSMS-ready schema script (no DROP DATABASE)
│   └── SeedData.sql           # Core skills lookup seed script
├── docs/
│   └── ER-Diagram.md          # Mermaid Entity-Relationship diagram
├── tests/
│   └── JobConnect.Tests/      # xUnit automated business-rule tests
├── README.md
└── .gitignore
```

---

## 3. Prerequisites (Windows 11, No Docker)

1. **.NET 10 SDK** — Verify: `dotnet --version`
2. **Node.js 20+ (LTS)** — Verify: `node --version` and `npm --version`
3. **Microsoft SQL Server** (Developer or Express edition) and **SQL Server Management Studio (SSMS)**
4. Optional EF CLI tool: `dotnet tool install --global dotnet-ef`

---

## 4. Database Setup (Choose ONE Method)

> **Important**: Use **either** the SQL script **or** EF Core migrations on a fresh database—do not run both against an already-initialized database to avoid conflicting schema history.

### Option A: EF Core Migrations (Recommended for Development)
1. Ensure SQL Server is running.
2. Update `ConnectionStrings:Default` in `backend/appsettings.Development.json` if needed:
   - **Windows Auth (Default instance)**:
     `Server=localhost;Database=JobConnect;Trusted_Connection=True;TrustServerCertificate=True`
   - **Windows Auth (SQL Express)**:
     `Server=.\\SQLEXPRESS;Database=JobConnect;Trusted_Connection=True;TrustServerCertificate=True`
   - **SQL Server Authentication**:
     `Server=localhost;Database=JobConnect;User Id=sa;Password=YOUR_PASSWORD;TrustServerCertificate=True`
3. Run:
   ```powershell
   cd backend
   dotnet ef database update
   ```
   When running in `Development` mode with `Seed:AutoMigrate = true`, the API also runs `MigrateAsync()` and seeds demo data automatically on startup.

### Option B: SQL Script in SSMS
1. Open SSMS and connect to your SQL Server instance (`localhost` or `.\SQLEXPRESS`).
2. Open `database/JobConnect.sql` and click **Execute** (`F5`).
3. Optionally execute `database/SeedData.sql` to populate core skills.
4. Set `"AutoMigrate": false` in `backend/appsettings.Development.json` before starting the backend if you created the schema via SSMS.

See the full Mermaid ER diagram in [`docs/ER-Diagram.md`](docs/ER-Diagram.md).

---

## 5. Secrets & Configuration

### Backend (`JWT` Key & Admin Account)
Never commit production secrets to Git. For local overrides, use **.NET User Secrets** or environment variables:

```powershell
cd backend
dotnet user-secrets set "Jwt:Key" "REPLACE-WITH-A-STRONG-RANDOM-SECRET-AT-LEAST-32-CHARS"
dotnet user-secrets set "ADMIN_EMAIL" "admin@jobconnect.local"
dotnet user-secrets set "ADMIN_PASSWORD" "YourStrong@AdminPassword1"
```

Or pass environment variables in PowerShell before running:
```powershell
$env:ADMIN_EMAIL="admin@jobconnect.local"
$env:ADMIN_PASSWORD="YourStrong@AdminPassword1"
```

### Frontend Environment Variable
Copy `frontend/.env.example` to `frontend/.env` (optional—defaults to `http://localhost:5000/api`):
```env
VITE_API_BASE_URL=http://localhost:5000/api
```

---

## 6. Running the Application (PowerShell)

### Start Backend (`http://localhost:5000`)
```powershell
cd backend
dotnet restore
dotnet build
dotnet run
```
- API Base URL: `http://localhost:5000/api`
- Swagger UI: `http://localhost:5000/swagger`
- Health Check: `http://localhost:5000/api/health`

### Start Frontend (`http://localhost:5173`)
Open a second PowerShell terminal:
```powershell
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 7. Development Demo Accounts

When `ASPNETCORE_ENVIRONMENT=Development` and `Seed:EnableDemoData=true` (enabled in `appsettings.Development.json`), the first startup seeds **hashed** accounts with default password `JobConnect@2026!` (override via `DEMO_SEED_PASSWORD` env var):

| Role | Email |
| :--- | :--- |
| Administrator | `admin@jobconnect.local` (or `ADMIN_EMAIL`) |
| Employer 1 (Northstar Labs) | `talent@northstarlabs.local` |
| Employer 2 (Cloudframe Systems) | `careers@cloudframe.local` |
| Employer 3 (BrightPath Digital) | `hr@brightpath.local` |
| Job Seeker 1 | `maya.chen@seeker.local` |
| Job Seeker 2 | `liam.brooks@seeker.local` |
| Job Seeker 3 | `sara.ahmed@seeker.local` |
| Job Seeker 4 | `noah.patel@seeker.local` |
| Job Seeker 5 | `chloe.kim@seeker.local` |

Seed data also includes **9 Job Categories**, **20 Skills**, **10 realistic Job Vacancies** (published, draft, closed), **6 sample Applications** with status history, and **Activity Logs**.

---

## 8. Key API Endpoints

| Group | Method & Route | Access |
| :--- | :--- | :--- |
| Auth | `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me` | Public / Auth |
| Categories | `GET /api/categories` | Public |
| Jobs | `GET /api/jobs`, `GET /api/jobs/{id}` | Public |
| Jobs (Employer) | `POST /api/jobs`, `PUT /api/jobs/{id}`, `DELETE /api/jobs/{id}`, `PATCH /api/jobs/{id}/publish`, `PATCH /api/jobs/{id}/close`, `GET /api/employer/jobs` | Employer |
| Employer Profile | `GET /api/employer/profile`, `PUT /api/employer/profile`, `POST /api/employer/logo`, `GET /api/employer/dashboard` | Employer |
| Seeker Profile | `GET /api/seeker/profile`, `PUT /api/seeker/profile`, `GET /api/seeker/dashboard` | Seeker |
| Documents | `POST /api/seeker/documents`, `GET /api/seeker/documents`, `DELETE /api/seeker/documents/{id}`, `GET /api/documents/{id}/download` | Seeker / Authorized |
| Applications | `POST /api/jobs/{id}/apply`, `GET /api/seeker/applications`, `GET /api/seeker/applications/{id}` | Seeker |
| Applications (Employer) | `GET /api/employer/applications`, `GET /api/employer/applications/{id}`, `PATCH /api/employer/applications/{id}/status` | Employer |
| Admin | `GET /api/admin/dashboard`, `GET /api/admin/users`, `GET /api/admin/users/{id}`, `PATCH /api/admin/users/{id}/status`, `GET /api/admin/jobs`, `DELETE /api/admin/jobs/{id}`, `GET /api/admin/activity-logs` | Admin |

Explore and test all endpoints interactively at `http://localhost:5000/swagger`.

---

## 9. Running Automated Tests

```powershell
dotnet test tests\JobConnect.Tests\JobConnect.Tests.csproj
```

---

## 10. Troubleshooting

- **Cannot connect to SQL Server**: Ensure the `MSSQLSERVER` or `MSSQL$SQLEXPRESS` service is running in Windows Services (`services.msc`) and verify `ConnectionStrings:Default`.
- **PowerShell blocks `npm`**: Run `npm.cmd install` / `npm.cmd run dev`, or adjust the user execution policy.
- **CORS error on frontend**: Confirm the frontend runs on `http://localhost:5173` (matches `Cors:AllowedOrigins` in `backend/appsettings.json`).
- **CV download returns 403**: Only the document owner, an employer who received an application containing that document, or an administrator can download it.

---

## 11. Pushing to GitHub

```powershell
git init
git add .
git commit -m "Initial commit: JobConnect full-stack recruitment platform"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main
```

`.gitignore` already excludes `node_modules`, `dist`, `bin`, `obj`, `.vs`, `.env`, local secrets, private uploads, and logs.
