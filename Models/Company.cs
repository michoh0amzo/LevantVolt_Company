namespace LevantVolt.Models;

public record CompanySettings(string Name="Your company", string Country="", string Currency="USD", string Language="English", decimal Waste=0, decimal Overhead=0, decimal Contingency=0, decimal Profit=0, List<Tax>? Taxes=null, int Decimals=2, string TimeZone="UTC", List<int>? WorkingDays=null, List<DateOnly>? Holidays=null);
public record TradeNeed(string Trade, int Workers, int Days, string? TaskId=null, List<string>? DependsOn=null);
public record WorkerInput(string Name, string Trade, decimal DailyRate, bool Active=true);
public record SupplierInput(string Name, string Area, string Keywords, string Website, bool Sponsored=false);
public record ProductInput(int SupplierId, string Name, string Unit, decimal Price, string Currency, string Url, bool Available, string CheckedOn);
public record ProjectInput(string Customer, string Email, string Location, Quote Quote, List<TradeNeed> Workforce, int MaxWorkers, DateOnly Earliest, DateOnly? Deadline, decimal? Budget = null);
public record Assignment(int WorkerId, string Trade, DateOnly Day, decimal DailyRate);
public record ScheduleResult(bool Feasible, string Message, DateOnly? Start, DateOnly? End, List<Assignment> Assignments, decimal LabourCost);
public record ApprovalInput(Quote Quote, List<TradeNeed> Workforce, int MaxWorkers, DateOnly Earliest, DateOnly? Deadline);
public class Worker { public int Id {get;set;} public string Name {get;set;}=""; public string Trade {get;set;}=""; public decimal DailyRate {get;set;} public bool Active {get;set;}=true; }
public class Supplier { public int Id {get;set;} public string Name {get;set;}=""; public string Area {get;set;}=""; public string Keywords {get;set;}=""; public string Website {get;set;}=""; public bool Sponsored {get;set;} }
public class Product { public int Id {get;set;} public int SupplierId {get;set;} public string Name {get;set;}=""; public string Unit {get;set;}=""; public decimal Price {get;set;} public string Currency {get;set;}=""; public string Url {get;set;}=""; public bool Available {get;set;} public string CheckedOn {get;set;}=""; }
public class Project { public Guid Id {get;set;}=Guid.NewGuid(); public string AccessHash {get;set;}=""; public string Customer {get;set;}=""; public string Email {get;set;}=""; public string Location {get;set;}=""; public string Payload {get;set;}=""; public string Status {get;set;}="Pending"; public string? ApprovedPayload {get;set;} public string? Schedule {get;set;} public DateTime Created {get;set;}=DateTime.UtcNow; }
public class Booking { public int Id {get;set;} public int WorkerId {get;set;} public DateOnly Day {get;set;} public Guid? ProjectId {get;set;} }
public class Setting { public int Id {get;set;}=1; public string Json {get;set;}=""; }
