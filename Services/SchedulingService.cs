using LevantVolt.Models;
namespace LevantVolt.Services;
public static class SchedulingService
{
    private static string TradeKey(string value)
    {
        var key = string.Concat(value.Normalize(System.Text.NormalizationForm.FormD).Where(c => System.Globalization.CharUnicodeInfo.GetUnicodeCategory(c) != System.Globalization.UnicodeCategory.NonSpacingMark)).Trim().ToLowerInvariant();
        return key switch { "electricien" or "electricienne" => "electrician", "plombier" => "plumber", "menuisier" or "charpentier" => "carpenter", "manœuvre" or "manoeuvre" or "ouvrier general" => "general labourer", "installateur solaire" => "solar installer", "peintre" => "painter", "carreleur" => "tile installer", "technicien cvc" => "hvac technician", _ => key };
    }
    // Legacy rows remain sequential. Explicit dependency lists permit overlapping independent tasks.
    public static ScheduleResult Plan(List<Worker> workers, List<Booking> bookings, List<TradeNeed> needs, int maxWorkers, DateOnly earliest, DateOnly? deadline, DateOnly today, List<int>? workingDays=null, List<DateOnly>? holidays=null)
    {
        ScheduleResult Fail(string message)=>new(false,message,null,null,[],0);
        if(needs is null || needs.Count is <1 or >30 || maxWorkers is <1 or >100 || needs.Any(n=>n is null || string.IsNullOrWhiteSpace(n.Trade) || n.Workers<1 || n.Workers>maxWorkers || n.Days is <1 or >90)) return Fail("Review trade requirements, crew size and duration.");
        var workdays=(workingDays??[1,2,3,4,5]).ToHashSet();
        if(workdays.Count==0 || workdays.Any(d=>d<0||d>6))return Fail("Invalid company work calendar.");
        var closed=(holidays??[]).ToHashSet();
        bool Working(DateOnly d)=>workdays.Contains((int)d.DayOfWeek)&&!closed.Contains(d);
        if(earliest<today) earliest=today;
        var horizon=today.AddDays(365);
        if(earliest>horizon)return Fail("Start date is outside the one-year planning horizon.");
        var end=deadline.HasValue&&deadline.Value<horizon?deadline.Value:horizon;
        var ids=needs.Select((n,i)=>string.IsNullOrWhiteSpace(n.TaskId)?$"task-{i+1}":n.TaskId.Trim()).ToList();
        if(ids.Distinct(StringComparer.OrdinalIgnoreCase).Count()!=ids.Count)return Fail("Task identifiers must be unique.");
        var dependencies=needs.Select((n,i)=>n.DependsOn??(i==0?new List<string>():[ids[i-1]])).ToList();
        if(dependencies.Any(ds=>ds.Any(d=>string.IsNullOrWhiteSpace(d)||!ids.Contains(d,StringComparer.OrdinalIgnoreCase))))return Fail("Unknown task dependency.");
        var occupied=bookings.Select(b=>(b.WorkerId,b.Day)).ToHashSet();
        var result=new List<Assignment>();
        var daily=new Dictionary<DateOnly,int>();
        var finished=new Dictionary<string,DateOnly>(StringComparer.OrdinalIgnoreCase);
        var remaining=Enumerable.Range(0,needs.Count).ToList();
        while(remaining.Count>0)
        {
            var index=remaining.FindIndex(i=>dependencies[i].All(finished.ContainsKey));
            if(index<0)return Fail("Task dependencies contain a cycle.");
            var i=remaining[index];remaining.RemoveAt(index);
            var need=needs[i];
            var start=earliest;
            foreach(var dep in dependencies[i])if(finished[dep]>=start)start=finished[dep].AddDays(1);
            var eligible=workers.Where(w=>w.Active&&TradeKey(w.Trade)==TradeKey(need.Trade)).OrderBy(w=>w.Id).ToList();
            if(eligible.Count<need.Workers)return Fail($"Not enough registered {need.Trade} workers. Arrange qualified subcontractors or revise scope.");
            bool found=false;
            for(var candidate=start;candidate<=end;candidate=candidate.AddDays(1))
            {
                if(!Working(candidate))continue;
                var days=new List<DateOnly>();
                for(var day=candidate;day<=end&&days.Count<need.Days;day=day.AddDays(1))if(Working(day))days.Add(day);
                if(days.Count!=need.Days)break;
                if(days.Any(d=>daily.GetValueOrDefault(d)+need.Workers>maxWorkers))continue;
                var crew=eligible.Where(w=>days.All(d=>!occupied.Contains((w.Id,d)))).Take(need.Workers).ToList();
                if(crew.Count!=need.Workers)continue;
                foreach(var day in days)
                {
                    daily[day]=daily.GetValueOrDefault(day)+need.Workers;
                    foreach(var w in crew){occupied.Add((w.Id,day));result.Add(new(w.Id,w.Trade,day,w.DailyRate));}
                }
                finished[ids[i]]=days[^1];found=true;break;
            }
            if(!found)return Fail($"No feasible {need.Trade} crew within the requested range, considering dependencies, crew limit and bookings.");
        }
        return new(true,"Provisional schedule; only company approval reserves workers. Greedy planning, not a guaranteed optimal schedule.",result.Min(x=>x.Day),result.Max(x=>x.Day),result,result.Sum(x=>x.DailyRate));
    }
}
