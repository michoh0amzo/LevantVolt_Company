# LevantVolt

AI-assisted contracting, project estimation, workforce coordination and supplier discovery. A configurable single-company application for contractors in any country. The customer describes a project; the system clarifies its scope, estimates resources, checks registered crews, matches supplier records and submits a request for company review.

**AI understands. C# calculates. The database provides facts. The company approves commitments.**

## Run in Visual Studio 2026

Requires .NET 10 SDK and the ASP.NET/web development workload. Open `LevantVolt.slnx`, restore NuGet packages, select the Local profile and run. SQLite is initialized automatically in `App_Data/levantvolt.db`. No Node.js or database server needed.

From Developer PowerShell in the project folder, set a unique administrator password (12+ characters):

```powershell
$password = Read-Host 'Administrator password' -AsSecureString
dotnet user-secrets set 'Admin:Password' ([System.Net.NetworkCredential]::new('', $password).Password)
Remove-Variable password
```

Optional AI: choose `gemini` or `openai`, then set a model supported by your own API account. Models and prices change; no model ID is assumed.

```powershell
dotnet user-secrets set 'AI:Provider' 'gemini'
dotnet user-secrets set 'AI:Model' 'YOUR_SUPPORTED_MODEL'
$key = Read-Host 'AI API key' -AsSecureString
dotnet user-secrets set 'AI:ApiKey' ([System.Net.NetworkCredential]::new('', $key).Password)
Remove-Variable key
dotnet build
dotnet run --launch-profile Local
```

Open http://localhost:5187/admin.html and configure country, company name, currency, taxes, markups and time zone. Add workers with consistent trade names and daily rates, mark absences, add suppliers and product offers. Open the customer portal at http://localhost:5187/.

## Workflow

1. Customer provides contact, location and project description; AI receives project details but not the dedicated customer contact fields. Avoid placing personal information in the description.
2. AI proposes project-specific clarification questions and selectable work packages, then materials, labour, preliminary price allowances and staffing requirements. The manual workflow is available without AI.
3. Customer edits estimate lines, trade needs, maximum crew, earliest date and deadline. The server calculates totals under company policy. Registered worker availability gives a provisional date range and labour cost.
4. Supplier matches use company-entered keywords, areas and product records; sponsored listings are labeled. External searches open Google web or Maps links. Offers are recorded observations, not live stock or checkout.
5. Customer submits a request and receives a private tracking code; requests are pending, not bookings.
6. Administrator reviews estimate and staffing, revises lines and approves. Scheduling is recomputed and workers reserved in a database transaction. Actual daily labour rates replace marked estimated labour lines. Customer can retrieve approved costs and dates using request ID plus access code.
7. Administrator advances status to In progress and Completed, or rejects pending requests/cancels approved jobs. Cancellation releases reservations. Print the customer preliminary estimate via browser PDF.

## Architecture

```mermaid
flowchart TD
  C[Customer portal] --> API[ASP.NET Core API]
  A[Company dashboard] --> API
  API --> AI[OpenAI or Gemini adapter]
  API --> P[C# pricing service]
  API --> S[C# scheduling service]
  API --> DB[(SQLite / EF Core)]
  S --> DB
```

- `Models`: requests, workers, suppliers, products, quote and schedule records.
- `Data`: EF Core SQLite persistence and booking uniqueness.
- `Services`: AI, pricing and scheduling.
- `wwwroot`: dependency-free customer and administrator interfaces.
- `Program.cs`: API routes, authentication and configuration.
- `docs`: validation and release notes.

## Scheduling assumptions and limitations

Sequential trade packages, whole working days, Monday-Friday, same crew per trade package, one-year horizon, company time zone. Maximum simultaneous workforce and deadline are checked. Availability is based only on registered active workers and recorded bookings/absences. Register vetted subcontractors as workers; certifications, delivery dates, holidays (block manually), travel times and detailed task dependencies are not automatically verified. No automatic dispatch or customer binding contract. All hazardous work requires qualified local review. Currency conversion is not included. AI draft language is configurable; UI is English.

## Security and deployment

This is a local development/review edition, intentionally restricted to loopback. Public hosting, multi-company tenancy, individual staff/customer accounts, password reset, email notifications, automated supplier APIs and a production security assessment are not included. Admin authentication uses a server-configured secret and cookie; customer tracking uses a random bearer code stored as a hash. Keep the code private. Do not commit real customer data, database files, API credentials or keys. Back up the local database separately. SQLite EnsureCreated is used for the first schema; migrations are needed for future schema changes. Do not delete a real database to upgrade it.

## Validation

JavaScript syntax checked during packaging. .NET SDK and live provider testing were unavailable in the packaging environment; build and follow `docs/test-plan.md` before release. This is not a verified production-ready deployment.
