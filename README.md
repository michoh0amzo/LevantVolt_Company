# LevantVolt

**AI-assisted contracting and project planning platform**

LevantVolt transforms customer requirements into editable work scopes, material estimates, workforce schedules and quotations. It connects a customer planning portal with a company operations dashboard, while keeping pricing, reservations and approvals under company control.

> AI interprets requirements. C# calculates costs. The database supplies facts. The company approves commitments.

## Features

- AI-assisted project intake, clarification and selectable work packages with prerequisites.
- Editable material, labour and other cost estimates with search, sorting and line totals.
- Dependency-aware workforce scheduling, crew limits, registered availability, holidays and alternative deadlines.
- Weekly workforce calendar and transactional worker reservations.
- Supplier and sponsor discovery using registered catalog offers and declared delivery areas.
- Budget comparisons and potential savings scenarios based on recorded offers.
- Configurable taxes, waste, overhead, contingency, markup, currency and company time zone.
- Administrator project review, approval and status management.
- Private customer tracking with random access codes and administrator-assisted recovery.
- Responsive cloud, teal, coral and indigo interface with dedicated company navigation.
- Optional fictional demo import for empty operational databases.

## Technology

| Layer | Technology |
| --- | --- |
| Backend | C#, ASP.NET Core 10 Minimal APIs |
| Persistence | SQLite, Entity Framework Core |
| Frontend | HTML, CSS, vanilla JavaScript |
| AI | Configurable Gemini or OpenAI API |
| Verification | .NET regression checks, GitHub Actions |

## Architecture

```mermaid
flowchart TD
  C[Customer portal] --> API[ASP.NET Core API]
  A[Authenticated company dashboard] --> API
  API --> AI[AI advisor]
  API --> P[Pricing service]
  API --> S[Scheduling service]
  API --> DB[(SQLite)]
  S --> DB
```

## Getting started

Install the .NET 10 SDK. Visual Studio users can open `LevantVolt.slnx` with the ASP.NET/web development workload.

In the repository directory, configure a unique administrator password of at least 12 characters:

```powershell
$password = Read-Host 'Administrator password' -AsSecureString
dotnet user-secrets set 'Admin:Password' ([System.Net.NetworkCredential]::new('', $password).Password)
Remove-Variable password
```

AI is optional for manual estimation. To enable Gemini, use a model supported by your API account:

```powershell
dotnet user-secrets set 'AI:Provider' 'gemini'
dotnet user-secrets set 'AI:Model' 'YOUR_SUPPORTED_MODEL'
$key = Read-Host 'AI API key' -AsSecureString
dotnet user-secrets set 'AI:ApiKey' ([System.Net.NetworkCredential]::new('', $key).Password)
Remove-Variable key
dotnet build LevantVolt.csproj
dotnet run --launch-profile Local
```

Use `openai` instead of `gemini` with an appropriate model and API key if desired.

- Customer portal: http://localhost:5187/
- Administration: http://localhost:5187/admin.html

Configure company details, currency, taxes, working days and holidays. Register workers, suppliers and product offers, or import explicitly fictional demo records into an empty operational database. SQLite initializes automatically in `App_Data/levantvolt.db`.

## Workflow

1. Describe a project and resolve missing requirements.
2. Select scope and prerequisites, then review estimated quantities, costs and trades.
3. Check provisional workforce availability and compare recorded supplier offers.
4. Calculate the quotation and submit a project request. Save both tracking credentials privately.
5. The administrator reviews costs and schedule. Approval recalculates labour costs and reserves workers transactionally.
6. Track the approved quotation and schedule, and manage project status through completion.

## Verification

```powershell
dotnet build LevantVolt.csproj
dotnet run --project tests/PlannerChecks.csproj
node --check wwwroot/app.js
node --check wwwroot/admin.js
dotnet list LevantVolt.csproj package --vulnerable --include-transitive
```

Node.js is needed only for the optional JavaScript syntax checks, not to run the application. See [acceptance test plan](docs/test-plan.md) and [release notes](docs/release-notes.md).

## Scope and limitations

This release is a local, single-company portfolio and demonstration application, not a certified production hosting solution. Scheduling uses a greedy dependency-aware algorithm, whole working days and a one-year horizon; legacy tasks remain sequential. It does not guarantee an optimal schedule. Supplier offers are recorded data, not live stock, delivery guarantees or purchases. AI estimates and technical recommendations require qualified local review. Currency conversion and full interface translation are not included; AI draft language is configurable.

## Security and data

Local loopback access is intentional. Administrator authentication uses a configured secret and cookie; tracking uses randomly generated codes stored as hashes. Public internet deployment, multi-tenant accounts and a comprehensive production security assessment are outside this release. Never commit API keys, real customer information or local databases. Back up SQLite before upgrades. Do not delete an operational database to install an update.

## Author

Sharbel Hamzo | Mechatronics Engineering & IT

[LinkedIn](https://www.linkedin.com/in/sharbel-hamzo-eng-217a40227/)
