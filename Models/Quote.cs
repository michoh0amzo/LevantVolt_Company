namespace LevantVolt.Models;

public record QuoteLine(string Name, string Unit, decimal Quantity, decimal UnitCost, bool Material = true, bool Labour = false);
public record Tax(string Name, decimal Rate, bool Compound = false);
public record Quote(string Company, string Country, string Currency, string Language, string Client,
    string Description, List<QuoteLine> Lines, decimal Waste, decimal Overhead, decimal Contingency,
    decimal Profit, List<Tax> Taxes, int Decimals = 2);
public record SavedQuote(Guid Id, DateTimeOffset Created, Quote Quote, QuoteTotals Totals);
public record QuoteTotals(decimal Materials, decimal Other, decimal Waste, decimal Overhead,
    decimal Contingency, decimal Profit, decimal Subtotal, List<TaxTotal> Taxes, decimal Total);
public record TaxTotal(string Name, decimal Amount);
public record Intake(string Country, string Language, string Description, string Currency = "USD",
    string Location = "", string Answers = "", string SelectedScope = "", string Stage = "plan");
public record ProjectQuestion(string Id, string Prompt, string Hint);
public record WorkPackage(string Name, string Description, bool Essential, List<string> Details, string? Id=null, List<string>? DependsOn=null);
public record Suggestion(string Name, string Unit, decimal Quantity, bool Material,
    decimal? UnitCost = null, string Category = "", string Basis = "", bool Labour = false);
public record IntakeResult(string Summary, List<Suggestion> Lines, List<ProjectQuestion> Questions,
    List<WorkPackage> Packages, List<string> Warnings, string Schedule = "", List<TradeNeed>? Workforce = null, int? MaxWorkers = null, decimal? Budget = null, string? Earliest = null, string? Deadline = null, int? DesiredWorkingDays = null, string? ProjectLocation = null);
