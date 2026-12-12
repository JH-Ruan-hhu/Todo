using System.Text.Json.Nodes;

namespace TodoApp;

public sealed partial class TaskService
{
    // A bounded, atomically replaced overlay. Both files are included in the
    // installer's existing *.json snapshot. Never replay against a newer base.
    private const string PendingFile = "tasks.pending.json";
    private const string Generation = "_todoCheckpoint";
    private const int PendingLimit = 64;
    private readonly Dictionary<string,int> positions = new(StringComparer.Ordinal);
    private readonly Dictionary<string,JsonObject> pending = new(StringComparer.Ordinal);
    private readonly Dictionary<int,int> maxOrder = new();
    internal event Action? ScheduleChanged;
    internal event Action<string>? Withdraw;

    private void LoadChanges()
    {
        string path = Path.Combine(store.DirectoryPath,PendingFile);
        if (File.Exists(path))
        {
            IndexPositions();
            if (!File.Exists(Path.Combine(store.DirectoryPath,"tasks.json")))
                throw new InvalidDataException("任务主文件缺失，已保留待合并的任务。");
            var saved = store.ReadObject(PendingFile, () => throw new InvalidDataException("缺少任务增量文件"));
            if (saved["base"] is not JsonValue value || !value.TryGetValue<string>(out var generation) || saved["rows"] is not JsonArray changes)
                throw new InvalidDataException("任务增量文件格式异常，已停止保存。");
            if (generation == S(document,Generation))
            {
                foreach (var item in changes)
                {
                    if (item is not JsonObject entry || S(entry,"id").Length == 0)
                        throw new InvalidDataException("任务增量缺少 ID。");
                    string id = S(entry,"id");
                    var row = Copy(entry);
                    if (!pending.TryAdd(id,row)) throw new InvalidDataException("任务增量 ID 重复。");
                    if (positions.TryGetValue(id,out int at)) Rows[at] = row;
                    else { positions.Add(id,Rows.Count); Rows.Add(row); }
                }
            }
        }
        RebuildIndexes();
    }

    private void IndexPositions()
    {
        positions.Clear();
        for (int i=0; i<Rows.Count; i++) positions.Add(S(Rows[i]!.AsObject(),"id"),i);
    }

    private void RebuildIndexes()
    {
        IndexPositions();
        deadlines.Clear();
        perTask.Clear();
        delivered.Clear();
        maxOrder.Clear();
        foreach (var row in Tasks) IndexRow(row);
    }

    private void IndexRow(JsonObject row)
    {
        if (Active(row))
        {
            int q = N(row,"quadrant");
            maxOrder[q] = Math.Max(maxOrder.GetValueOrDefault(q),N(row,"order"));
        }
        IndexReminders(row);
    }

    private void SaveRows(IEnumerable<JsonObject> updates)
    {
        var next = new Dictionary<string,JsonObject>(pending,StringComparer.Ordinal);
        foreach (var row in updates) next[S(row,"id")] = row;
        if (next.Count >= PendingLimit || !File.Exists(Path.Combine(store.DirectoryPath,"tasks.json")))
        {
            Checkpoint();
            return;
        }
        store.WriteObject(PendingFile,new JsonObject {
            ["base"] = S(document,Generation), ["rows"] = Array(next.Values)
        });
        pending.Clear();
        foreach (var pair in next) pending.Add(pair.Key,pair.Value);
    }

    private void Checkpoint()
    {
        bool existed = document.ContainsKey(Generation);
        var old = document[Generation]?.DeepClone();
        document[Generation] = Guid.NewGuid().ToString("N");
        try { store.WriteObject("tasks.json",document); }
        catch
        {
            if (existed) document[Generation] = old; else document.Remove(Generation);
            throw;
        }
        pending.Clear();
        // A crash between replacement and deletion leaves an obsolete base ID.
        try { File.Delete(Path.Combine(store.DirectoryPath,PendingFile)); }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
    }

    public void Flush()
    {
        if (pending.Count != 0) Checkpoint();
    }

    // The WebView asks for all three collections once at bootstrap and after
    // structural changes. Native callers keep their original array contract.
    private object MutationResult(object? result,JsonObject args)
    {
        if (!B(args,"includeView")) return result ?? Visible();
        if (result is JsonObject sort)
        {
            if (N(sort,"moved") > 0) sort["view"] = ViewSnapshot();
            return sort;
        }
        return ViewSnapshot();
    }

    private JsonObject? Suggestion(JsonObject row) =>
        Active(row) && row["due_at"] is null && !Future(row) && !skippedSuggestions.Contains(S(row,"id"))
            ? DateParser.Parse(S(row,"title")) : null;

    private JsonArray Suggestions(IEnumerable<JsonObject> rows)
    {
        var found = new JsonArray();
        foreach (var row in rows)
            if (Suggestion(row) is { } parsed)
                found.Add(new JsonObject { ["id"]=S(row,"id"), ["parsed"]=parsed });
        return found;
    }

    private JsonObject ViewSnapshot()
    {
        var visible = new JsonArray();
        var upcoming = new JsonArray();
        var suggestions = new JsonArray();
        foreach (var row in Tasks)
        {
            if (B(row,"deleted")) continue;
            if (Active(row) && Future(row)) { upcoming.Add(Copy(row)); continue; }
            visible.Add(Copy(row));
            if (Suggestion(row) is { } parsed)
                suggestions.Add(new JsonObject { ["id"]=S(row,"id"), ["parsed"]=parsed });
        }
        return new JsonObject { ["taskRows"]=visible, ["upcoming"]=upcoming, ["suggestions"]=suggestions };
    }

    private JsonObject? SingleTarget(string command,JsonObject args)
    {
        if (command is "rename_task" or "set_note_task" or "set_due_task" or
            "snooze_task" or "star_task" or "delete_task" or "set_quadrant" or
            "set_repeat_task" or "restore_repeat_task")
            return Require(args);
        if (command == "stop_repeat_task")
        {
            var row = Require(args);
            return S(row,"status") == "done" ? null : row;
        }
        if (command is "complete_task" or "reopen_task" or "restore_task")
        {
            var row = Require(args,command == "restore_task");
            if (row["repeat"] is null) return row;
        }
        return null;
    }

    private object SaveSingle(JsonObject row, JsonObject? before)
    {
        if (before is null || !JsonNode.DeepEquals(before,row))
        {
            if (before is not null) Touch(row);
            var nextWake = NextReminder;
            SaveRows([row]);
            if (before is null) positions.Add(S(row,"id"),Rows.Count-1);
            IndexRow(row);
            if (nextWake != NextReminder) ScheduleChanged?.Invoke();
        }
        // The WebView merges this one value into its existing list.
        return new JsonObject {
            ["taskDelta"] = Copy(row), ["suggestion"] = Suggestion(row),
            ["visible"] = !B(row,"deleted") && (S(row,"status") == "done" || !Future(row)),
            ["upcoming"] = Active(row) && Future(row)
        };
    }

    private void RollbackRow(JsonObject snapshot)
    {
        string id = S(snapshot,"id");
        Rows[positions[id]] = snapshot;
        if (pending.ContainsKey(id)) pending[id] = snapshot;
        IndexRow(snapshot);
    }

    private void RestoreDocument(JsonObject snapshot)
    {
        document = snapshot;
        RebuildIndexes();
        foreach (string id in pending.Keys.ToArray()) pending[id] = Rows[positions[id]]!.AsObject();
    }
}
