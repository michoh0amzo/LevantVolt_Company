# LevantVolt v1.0.0

Initial public source release of the local contracting and project planning application.

## Highlights

- End-to-end AI-assisted project planning and company approval workflow.
- Editable estimates, server-side quotation calculations and budget comparisons.
- Dependency-aware workforce scheduling, holidays, crew limits and calendar.
- Registered supplier catalog, sponsorship labels and recorded price comparisons.
- Private project tracking, tracking code rotation and historical approved totals.
- Responsive LevantVolt visual identity adapted from the design prototype.
- Optional fictional demo records and automated regression checks.

## Upgrade and setup

Use .NET 10 SDK. Preserve and back up App_Data before updating. Configure credentials through .NET user secrets. Existing records without dependency fields retain sequential scheduling semantics. See README for setup.

## Known limitations

Local-only deployment; no public hosting hardening or comprehensive production security audit. Scheduling is greedy rather than globally optimized. Supplier data is recorded, not live; delivery coverage is manually declared. Full UI localization, automatic currency conversion and advanced task-level execution tracking are not included. AI estimates require human verification.

## Validation

The project owner reports successful local workflow and redesigned interface testing. The repository includes regression checks and a CI workflow; independently verify the latest CI run and acceptance checklist before deployment.
