using LevantVolt.Models;
namespace LevantVolt.Services;
public static class SchedulingService
{
    private static string TradeKey(string value)
    {
        var key = string.Concat(value.Normalize(System.Text.NormalizationForm.FormD).Where(c => System.Globalization.CharUnicodeInfo.GetUnicodeCategory(c) != System.Globalization.UnicodeCategory.NonSpacingMark)).Trim().ToLowerInvariant();
        return key switch { "electricien" or "electricienne" => "electrician", "plombier" => "plumber", "menuisier" or "charpentier" => "carpenter", "manœuvre" or "manoeuvre" or "ouvrier general" => "general labourer", "installateur solaire" => "solar installer", "peintre" => "painter", "carreleur" => "tile installer", "technicien cvc" => "hvac technician", _ => key };
    }
    // Conservative sequential trade scheduling; weekends and registered absences are excluded.
    public static ScheduleResult Plan(List<Worker> workers, List<Booking> bookings, List<TradeNeed> needs, int maxWorkers, DateOnly earliest, DateOnly? deadline, DateOnly today)
    {
        ScheduleResult Fail(string message)=>new(false,message,null,null,[],0);
        if(needs is null || needs.Count is <1 or >30 || maxWorkers is <1 or >100 || needs.Any(n=>n is null || string.IsNullOrWhiteSpace(n.Trade) || n.Workers<1 || n.Workers>maxWorkers || n.Days is <1 or >90)) return Fail("Review trade requirements, crew size and duration.");
        if(earliest<today) earliest=today;
        if(earliest>today.AddDays(365)) return Fail("Start date is outside the one-year planning horizon.");
        var end=deadline.HasValue && deadline.Value<today.AddDays(365)?deadline.Value:today.AddDays(365);
        var occupied=bookings.Select(b=>(b.WorkerId,b.Day)).ToHashSet();
        var result=new List<Assignment>(); var cursor=earliest;
        foreach(var need in needs)
        {
            var eligible=workers.Where(w=>w.Active && TradeKey(w.Trade)==TradeKey(need.Trade)).OrderBy(w=>w.Id).ToList();
            if(eligible.Count<need.Workers) return Fail($"Not enough registered {need.Trade} workers. Company must arrange subcontractors or revise scope.");
            bool found=false;
            for(var candidate=cursor;candidate<=end;candidate=candidate.AddDays(1))
            {
                if(candidate.DayOfWeek is DayOfWeek.Saturday or DayOfWeek.Sunday) continue;
                var days=new List<DateOnly>();
                for(var day=candidate;day<=end && days.Count<need.Days;day=day.AddDays(1)) if(day.DayOfWeek is not (DayOfWeek.Saturday or DayOfWeek.Sunday)) days.Add(day);
                if(days.Count!=need.Days) break;
                var crew=eligible.Where(w=>days.All(d=>!occupied.Contains((w.Id,d)))).Take(need.Workers).ToList();
                if(crew.Count!=need.Workers) continue;
                foreach(var day in days) foreach(var w in crew) result.Add(new(w.Id,w.Trade,day,w.DailyRate));
                cursor=days[^1].AddDays(1); found=true;break;
            }
            if(!found) return Fail($"No available {need.Trade} crew within the requested date range.");
        }
        return new(true,"Provisional schedule; only company approval reserves workers.",result.Min(x=>x.Day),result.Max(x=>x.Day),result,result.Sum(x=>x.DailyRate));
    }
}
