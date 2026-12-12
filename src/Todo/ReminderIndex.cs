using System.Text.Json.Nodes;

namespace TodoApp;

public sealed partial class TaskService
{
    private sealed record Reminder(string Id, JsonObject Parent, JsonObject Item, DateTimeOffset Due);
    private readonly SortedSet<Reminder> deadlines = new(Comparer<Reminder>.Create((a,b) =>
    {
        int byTime = a.Due.CompareTo(b.Due);
        return byTime != 0 ? byTime : StringComparer.Ordinal.Compare(a.Id,b.Id);
    }));
    private readonly Dictionary<string,List<Reminder>> perTask = new(StringComparer.Ordinal);
    private readonly HashSet<string> delivered = new(StringComparer.Ordinal);
    public IEnumerable<string> NotificationTaskIds => delivered;
    public DateTimeOffset? NextReminder => deadlines.Min?.Due;

    private void IndexReminders(JsonObject parent)
    {
        string key = S(parent,"id");
        List<string>? previous = null;
        if (perTask.Remove(key,out var old))
            foreach (var entry in old) {
                deadlines.Remove(entry);
                if (delivered.Remove(entry.Id)) (previous ??= []).Add(entry.Id);
            }

        void Add(string id,JsonObject item)
        {
            string stamp = S(item,"due_at");
            if (!DateTimeOffset.TryParse(stamp,out var due)) return;
            var entry = new Reminder(id,parent,item,due);
            if (!perTask.TryGetValue(key,out var list)) perTask.Add(key,list = []);
            list.Add(entry);
            if (S(item,"reminded_for") == stamp) delivered.Add(id);
            else deadlines.Add(entry);
        }
        if (Active(parent))
        {
            Add(key,parent);
            foreach (var child in Subtasks(parent))
                if (!B(child,"completed")) Add(ChildNotificationId(parent,child),child);
        }
        if (previous is not null)
            foreach (string id in previous)
                if (!delivered.Contains(id)) Withdraw?.Invoke(id);
    }

    internal string? DueStamp(string id)
    {
        var target = NotificationTarget(id);
        return perTask.TryGetValue(target.Id,out var list) && list.Find(x=>x.Id==id) is { } item
            ? S(item.Item,"due_at") : null;
    }

    internal event Action<JsonObject>? RowChanged;

    internal void PublishNotificationResult(object? result)
    {
        if (result is JsonObject delta && delta["taskDelta"] is not null)
            RowChanged?.Invoke(delta);
        else
            Changed?.Invoke(); // A completed series can also create a successor.
    }

    // A stale button must never complete a task that has since been rescheduled.
    internal bool ApplyNotification(string id,string verb,string stamp)
    {
        Maintain();
        if (!delivered.Contains(id) || stamp.Length==0 || DueStamp(id)!=stamp) return false;
        var target = NotificationTarget(id);
        var parent = RequireId(target.Id);
        var args = new JsonObject { ["id"]=target.Id, ["subtaskId"]=target.SubtaskId };
        object? result;
        if (verb=="done")
        {
            if (target.SubtaskId is not null)
            {
                args["completed"]=true;
                result = Invoke("set_subtask_done",args);
            }
            else
            {
                if (Subtasks(parent).Any(child=>!B(child,"completed"))) return false;
                result = Invoke("complete_task",args);
            }
        }
        else
        {
            if (verb is not ("10" or "60" or "tomorrow")) return false;
            if (target.SubtaskId is null)
            {
                args["kind"]=verb=="tomorrow" ? "tomorrow" : "minutes";
                args["minutes"]=verb=="60" ? 60 : 10;
                result = Invoke("snooze_task",args);
            }
            else
            {
                var before=Copy(parent);
                var child=Subtasks(parent).Single(item=>S(item,"id")==target.SubtaskId);
                var due=verb=="tomorrow" ? new DateTimeOffset(DateTime.Today.AddDays(1).AddHours(9))
                    : DateTimeOffset.Now.AddMinutes(verb=="60" ? 60 : 10);
                child["due_at"]=DateParser.Format(due);
                child["reminded_for"]=null;
                try { result = SaveSingle(parent,before); }
                catch { RollbackRow(before); throw; }
            }
        }
        PublishNotificationResult(result);
        return true;
    }

    public void RetryNotification(string id)
    {
        var target = NotificationTarget(id);
        if (!perTask.TryGetValue(target.Id,out var list) || !delivered.Contains(id)) return;
        var entry = list.Find(x => x.Id == id);
        if (entry is null) return;
        var stamp = entry.Item["reminded_for"]?.DeepClone();
        entry.Item["reminded_for"] = null;
        try { SaveRows([entry.Parent]); }
        catch { entry.Item["reminded_for"] = stamp; throw; }
        IndexReminders(entry.Parent);
    }

    public void CheckReminders(Func<string,string,bool> notify)
    {
        Maintain();
        var now = DateTimeOffset.Now;
        var accepted = new List<(Reminder Entry,JsonNode? Previous)>();
        var changed = new HashSet<JsonObject>();
        try
        {
            foreach (var entry in deadlines)
            {
                if (entry.Due > now) break;
                string title = S(entry.Item,"title");
                if (entry.Parent != entry.Item) title += " · " + S(entry.Parent,"title");
                if (!notify(entry.Id,title)) continue;
                accepted.Add((entry,entry.Item["reminded_for"]?.DeepClone()));
                entry.Item["reminded_for"] = entry.Item["due_at"]!.DeepClone();
                changed.Add(entry.Parent);
            }
            if (changed.Count == 0) return;
            SaveRows(changed);
        }
        catch
        {
            foreach (var (entry,previous) in accepted) entry.Item["reminded_for"] = previous;
            throw;
        }
        foreach (var parent in changed) IndexReminders(parent);
    }
}
