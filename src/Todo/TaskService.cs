using System.Globalization;
using System.Text.Json.Nodes;

namespace TodoApp;

public sealed partial class TaskService
{
    private readonly DataStore store;
    private JsonObject document;
    private JsonObject flat;
    private string? maintainedDay;
    private readonly HashSet<string> skippedSuggestions;
    public event Action? Changed;
    internal event Action? BulkChanged;
    private JsonArray Rows => (JsonArray)document["tasks"]!;
    private IEnumerable<JsonObject> Tasks => Rows.OfType<JsonObject>();
    private static string Today => DateTime.Today.ToString("yyyy-MM-dd");
    private static string Stamp => DateTimeOffset.Now.ToString("yyyy-MM-dd'T'HH:mm:sszzz");
    private static JsonObject Copy(JsonObject value) => (JsonObject)value.DeepClone();
    private static string S(JsonObject o, string k, string fallback = "") => o[k] is JsonValue v && v.TryGetValue<string>(out var s) ? s : fallback;
    private static int N(JsonObject o, string k, int fallback = 0) => o[k] is JsonValue v && v.TryGetValue<int>(out var n) ? n : fallback;
    private static bool B(JsonObject o, string k) => o[k] is JsonValue v && v.TryGetValue<bool>(out var b) && b;
    private static bool Active(JsonObject row) => !B(row, "deleted") && S(row, "status") == "todo";
    private static string Series(JsonObject row) => row["repeat"] is JsonObject repeat ? S(repeat, "series") : "";
    private static JsonArray Array(IEnumerable<JsonObject> values) => new(values.Select(v => v.DeepClone()).ToArray());
    private static string[] Ids(JsonNode? value) => value is JsonArray a ? a.OfType<JsonValue>().Select(v => v.TryGetValue<string>(out var s) ? s : "").Where(s => s.Length > 0).Distinct().ToArray() : [];
    private static JsonArray IdArray(IEnumerable<string> values) => new(values.Select(s => (JsonNode?)JsonValue.Create(s)).ToArray());

    public TaskService(DataStore data)
    {
        store = data;
        document = data.ReadObject("tasks.json", () => new JsonObject { ["version"] = 2, ["tasks"] = new JsonArray() });
        if (document["tasks"] is not JsonArray a || a.Any(n => n is not JsonObject)) throw new InvalidDataException("任务列表格式异常，已停止写入以保护数据。");
        var unique = new HashSet<string>();
        if (Tasks.Any(t => S(t, "id").Length == 0 || !unique.Add(S(t, "id")))) throw new InvalidDataException("任务 ID 缺失或重复，已停止写入。");
        flat = data.ReadObject("flat-order.json", () => new JsonObject { ["ids"] = new JsonArray(), ["dragged"] = false });
        skippedSuggestions = Ids(store.Settings["due_scan_skipped"]).ToHashSet(StringComparer.Ordinal);
        LoadChanges();
        Maintain();
    }
    public bool Handles(string command) => command is "create_batch" or "list_tasks" or "list_upcoming" or "create_task" or "set_due_task" or "snooze_task" or "star_task" or "complete_task" or "reopen_task" or "set_quadrant" or "set_note_task" or "reorder_task" or "rename_task" or "delete_task" or "restore_task" or "set_repeat_task" or "stop_repeat_task" or "restore_repeat_task" or "skip_repeat_task" or "set_simple_mode" or "restore_order" or "reorder_by_date" or "get_flat_order" or "reorder_flat" or "save_flat_by_date" or "load_draft" or "save_draft" or "clear_draft" or "parse_due" or "make_due" or "scan_due" or "skip_due_scan" or "data_upgraded" or "clock_offset_ms" or "take_briefing" or "finish_briefing";
    public object? Invoke(string command, JsonObject args)
    {
        Maintain();
        if (IsSubtaskCommand(command)) return InvokeSubtask(command,args);
        switch (command)
        {
            case "create_batch": return CreateBatch(args);
            case "list_tasks": return B(args,"includeView") ? ViewSnapshot() : Visible();
            case "list_deleted_tasks": return Array(Tasks.Where(t=>B(t,"deleted")));
            case "list_upcoming": return Array(Tasks.Where(t => Active(t) && Future(t)));
            case "data_upgraded": return true;
            case "clock_offset_ms": return 0;
            case "take_briefing": return DateTime.Now.Hour is >= 5 and < 12 && store.Get("last_briefing_date", "") != Today;
            case "finish_briefing": store.Set("last_briefing_date", JsonValue.Create(Today)); return null;
            case "parse_due": return DateParser.Parse(S(args, "text"));
            case "make_due": return DateParser.Make(S(args, "date"), S(args, "time"));
            case "scan_due": return Suggestions(Tasks);
            case "skip_due_scan":
                var skipped = Ids(args["ids"]);
                store.Set("due_scan_skipped", IdArray(skippedSuggestions.Union(skipped)));
                skippedSuggestions.UnionWith(skipped);
                return null;
            case "load_draft": return store.ReadObject("draft.json", () => new JsonObject())["draft"]?.DeepClone() ?? ReadOriginalDraft();
            case "save_draft": store.WriteObject("draft.json", args["draft"]?.DeepClone() ?? new JsonObject()); return null;
            case "clear_draft": store.WriteObject("draft.json", new JsonObject()); return null;
            case "get_flat_order": return flat["ids"]?.DeepClone() ?? new JsonArray();
            case "reorder_flat": flat["ids"] = IdArray(Ids(args["ids"])); flat["dragged"] = true; store.WriteObject("flat-order.json", flat); return flat["ids"]!.DeepClone();
            case "save_flat_by_date": flat["ids"] = IdArray(Ids(args["ids"])); flat["dragged"] = !B(args, "undo"); store.WriteObject("flat-order.json", flat); return flat["ids"]!.DeepClone();
        }
        if (!Handles(command)) throw new InvalidOperationException("不支持的任务操作：" + command);
        bool creating = command == "create_task";
        var single = SingleTarget(command,args);
        var before = creating ? null : Copy(single ?? document);
        int previousCount = Rows.Count;
        object? result = null;
        try
        {
            switch (command)
            {
                case "create_task":
                    string title = Title(args); int quadrant = Quadrant(N(args, "quadrant"));
                    Rows.Add(NewTask(title,quadrant,maxOrder.GetValueOrDefault(quadrant)+1,args["dueAt"])); break;
                case "rename_task":
                    var rename = Require(args);
                    // A parsed time and its new title form a single undoable write.
                    string newTitle = Title(args);
                    if (args.ContainsKey("dueAt"))
                    {
                        var parsedDue = ValidDue(args["dueAt"]);
                        if (!JsonNode.DeepEquals(rename["due_at"],parsedDue))
                        {
                            rename["due_at"] = parsedDue;
                            rename["reminded_for"] = null;
                        }
                    }
                    rename["title"] = newTitle;
                    break;
                case "set_note_task": var note = Require(args); note["note"] = S(args, "text"); Touch(note); break;
                case "set_due_task": var due = Require(args); due["due_at"] = ValidDue(args["dueAt"]); due["reminded_for"] = null; Touch(due); break;
                case "snooze_task":
                    var snooze = Require(args); string kind = S(args, "kind");
                    snooze["due_at"] = kind switch { "none" => null, "tomorrow" => DateParser.Format(new DateTimeOffset(DateTime.Today.AddDays(1).AddHours(9))), "minutes" => DateParser.Format(DateTimeOffset.Now.AddMinutes(Math.Clamp(N(args, "minutes", 30), 1, 525600))), _ => throw new InvalidOperationException("无效的推迟方式") };
                    snooze["reminded_for"] = null; Touch(snooze); break;
                case "star_task": var star = Require(args); star["starred_on"] = B(args, "on") ? Today : null; Touch(star); break;
                case "complete_task": var complete = Require(args); if (S(complete, "status") == "done") break;
                    int unfinished=Subtasks(complete).Count(s=>!B(s,"completed"));
                    if(unfinished>0&&!B(args,"confirm_subtasks"))throw new InvalidOperationException($"还有 {unfinished} 项子任务未完成，仍要完成主任务吗？");
                    complete["status"] = "done"; complete["completed_at"] = Stamp; Touch(complete); Spawn(complete, true); break;
                case "reopen_task": var reopen = Require(args); RemoveSuccessors(reopen); reopen["status"] = "todo"; reopen["completed_at"] = null; Touch(reopen); break;
                case "delete_task": var delete = Require(args); delete["deleted"] = true; Touch(delete); break;
                case "restore_task": var restore = Require(args, true); RemoveSuccessors(restore); restore["deleted"] = false; Touch(restore); break;
                case "set_quadrant":
                    var move = Require(args); int q = Quadrant(N(args, "q")); move["quadrant"] = q;
                    move["order"] = args["order"]?.DeepClone() ?? JsonValue.Create(maxOrder.GetValueOrDefault(q) + 1); Touch(move); break;
                case "reorder_task":
                    var dragged = Require(args); var anchor = RequireId(S(args, "anchor")); int targetQ = N(anchor, "quadrant");
                    var ordered = Tasks.Where(t => Active(t) && N(t, "quadrant") == targetQ && t != dragged).OrderBy(t => N(t, "order")).ToList();
                    int insert = ordered.IndexOf(anchor); if (insert < 0) throw new InvalidOperationException("排序位置不存在");
                    dragged["quadrant"] = targetQ; ordered.Insert(insert + (B(args, "after") ? 1 : 0), dragged); Reindex(ordered); break;
                case "set_simple_mode":
                    var ids = Ids(args["ids"]); store.Set("simple_mode", args["on"]);
                    flat["ids"] = IdArray(ids); flat["dragged"] = false; store.WriteObject("flat-order.json", flat);
                    if (!B(args, "on")) foreach (var group in ids.Where(positions.ContainsKey).Select(id => Rows[positions[id]]!.AsObject()).GroupBy(t => N(t, "quadrant"))) Reindex(group); break;
                case "reorder_by_date":
                    var previous = new JsonArray(); int moved = 0;
                    foreach (var group in Tasks.Where(t => Active(t) && !Future(t) && (args["quadrant"] is null || N(t, "quadrant") == N(args, "quadrant"))).GroupBy(t => N(t, "quadrant")))
                    {
                        var old = group.OrderBy(t => N(t, "order")).ToList();
                        var sorted = old.OrderBy(t => S(t, "due_at", "9999")).ThenBy(t => N(t, "order")).ToList();
                        for (int i = 0; i < sorted.Count; i++) if (sorted[i] != old[i]) { previous.Add(new JsonObject { ["id"] = S(sorted[i], "id"), ["order"] = N(sorted[i], "order") }); moved++; }
                        if (moved > 0) Reindex(sorted);
                    }
                    result = new JsonObject { ["moved"] = moved, ["before"] = previous }; break;
                case "restore_order": if (args["before"] is JsonArray priorOrder) foreach (var pos in priorOrder.OfType<JsonObject>()) { var row = RequireId(S(pos, "id")); row["order"] = pos["order"]?.DeepClone(); Touch(row); } break;
                case "set_repeat_task":
                    var recurring = Require(args); var rule = ValidateRule(args["rule"] as JsonObject ?? throw new InvalidOperationException("缺少循环规则"));
                    rule["series"] = Series(recurring).Length > 0 ? Series(recurring) : S(recurring, "id");
                    rule["on"] = recurring["repeat"] is JsonObject prior ? S(prior, "on", Today) : Today; rule["streak"] = recurring["repeat"] is JsonObject streak ? N(streak, "streak") : 0;
                    recurring["repeat"] = rule; Touch(recurring); break;
                case "stop_repeat_task": var stop = Require(args); if (S(stop, "status") == "done") RemoveSuccessors(stop); else { stop["repeat"] = null; Touch(stop); } break;
                case "restore_repeat_task": var repeatRestore = Require(args); if (args["repeat"] is JsonObject restoreRule) { ValidateRule(restoreRule); repeatRestore["repeat"] = restoreRule.DeepClone(); Touch(repeatRestore); } break;
                case "skip_repeat_task": var skipRow = Require(args); if (skipRow["repeat"] is not JsonObject) throw new InvalidOperationException("任务没有循环规则"); skipRow["deleted"] = true; Touch(skipRow); Spawn(skipRow, false); break;
            }
            if (creating) return SaveSingle(Rows[previousCount]!.AsObject(),null);
            if (single is not null) return SaveSingle(single,before);
            if (!JsonNode.DeepEquals(before,document)) Checkpoint();
            else return MutationResult(result,args);
        }
        catch
        {
            if (creating) { if (Rows.Count > previousCount) Rows.RemoveAt(previousCount); }
            else if (single is not null) RollbackRow(before!);
            else RestoreDocument(before!);
            throw;
        }
        RebuildIndexes();
        ScheduleChanged?.Invoke();
        BulkChanged?.Invoke();
        return MutationResult(result,args);
    }

    private JsonNode? ReadOriginalDraft()
    {
        var draft = store.ReadObject("draft.json", () => new JsonObject());
        return draft.ContainsKey("text") ? draft.DeepClone() : null;
    }
    private JsonArray Visible() => Array(Tasks.Where(t => !B(t, "deleted") && (S(t, "status") == "done" || !Future(t))));
    private static bool Future(JsonObject row) => row["repeat"] is JsonObject r && string.CompareOrdinal(S(r, "on"), Today) > 0;
    private JsonObject Require(JsonObject args, bool deleted = false) => RequireId(S(args, "id"), deleted);
    private JsonObject RequireId(string id, bool deleted = false) => positions.TryGetValue(id,out int at) && Rows[at] is JsonObject found && (deleted || !B(found,"deleted")) ? found : throw new InvalidOperationException("找不到任务");
    private static void Touch(JsonObject row) => row["updated_at"] = Stamp;
    private static string NewId() => "t_" + DateTime.Now.ToString("yyyyMMddHHmmss") + "_" + Guid.NewGuid().ToString("N")[..8];
    private static string Title(JsonObject args) { string title = S(args, "title").Trim(); return title.Length > 0 ? title : throw new InvalidOperationException("请填写任务标题"); }
    private static int Quadrant(int q) => q is >= 0 and <= 4 ? q : throw new InvalidOperationException("无效象限");
    private static JsonNode? ValidDue(JsonNode? value) { if (value is null) return null; if (DateTimeOffset.TryParse(value.GetValue<string>(), out var due)) return JsonValue.Create(DateParser.Format(due)); throw new InvalidOperationException("无效的提醒时间"); }
    private static void Reindex(IEnumerable<JsonObject> ordered) { int i = 0; foreach (var row in ordered) { row["order"] = ++i; Touch(row); } }
    private static JsonObject ValidateRule(JsonObject input)
    {
        var rule = Copy(input); string kind = S(rule, "rule");
        if (kind is not ("daily" or "weekdays" or "weekly" or "monthly")) throw new InvalidOperationException("无效循环规则");
        int[] days = input["weekdays"] is JsonArray list ? list.Select(n => n?.GetValue<int>() ?? 0).Distinct().Order().ToArray() : [];
        if (kind == "weekly" && (days.Length == 0 || days.Any(n => n is < 1 or > 7))) throw new InvalidOperationException("请至少选择一个星期");
        int month = N(rule, "month_day"); if (kind == "monthly" && month is < 1 or > 31) throw new InvalidOperationException("每月日期必须在 1 至 31 之间");
        if (rule["until"] is JsonValue end && (!DateOnly.TryParseExact(end.GetValue<string>(), "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var until) || until < DateOnly.FromDateTime(DateTime.Today))) throw new InvalidOperationException("循环结束日期不能早于今天");
        rule["weekdays"] = new JsonArray((kind == "weekly" ? days : []).Select(n => (JsonNode?)JsonValue.Create(n)).ToArray());
        rule["month_day"] = kind == "monthly" ? JsonValue.Create(month) : null;
        if (!rule.ContainsKey("until")) rule["until"] = null; return rule;
    }
    private void RemoveSuccessors(JsonObject source)
    {
        string series = Series(source); if (series.Length == 0) return;
        string on = source["repeat"] is JsonObject repeat ? S(repeat, "on") : "";
        foreach (var row in Tasks.Where(t => t != source && Active(t) && Series(t) == series && t["repeat"] is JsonObject r && string.CompareOrdinal(S(r, "on"), on) > 0).ToList()) { row["deleted"] = true; Touch(row); }
    }
    private void Spawn(JsonObject source, bool completed, DateOnly? earliest = null)
    {
        if (source["repeat"] is not JsonObject repeat) return;
        string series = S(repeat, "series", S(source, "id"));
        if (Tasks.Any(t => t != source && Active(t) && Series(t) == series)) return;
        DateOnly on = DateOnly.TryParse(S(repeat, "on"), out var parsed) ? parsed : DateOnly.FromDateTime(DateTime.Today);
        DateOnly day = on.AddDays(1); if (earliest is DateOnly floor && day < floor) day = floor;
        int monthDay = N(repeat, "month_day", on.Day);
        var week = repeat["weekdays"] is JsonArray days ? days.Select(n => n?.GetValue<int>() ?? 0).ToHashSet() : [];
        for (int i = 0; i < 3700; i++, day = day.AddDays(1))
        {
            int weekday = ((int)day.DayOfWeek + 6) % 7 + 1;
            bool match = S(repeat, "rule") switch { "daily" => true, "weekdays" => weekday <= 5, "weekly" => week.Contains(weekday), "monthly" => day.Day == Math.Min(monthDay, DateTime.DaysInMonth(day.Year, day.Month)), _ => false };
            if (!match) continue;
            if (DateOnly.TryParse(S(repeat, "until"), out var until) && day > until) return;
            JsonObject next = Copy(source); next["id"] = NewId(); next["status"] = "todo"; next["deleted"] = false; next["completed_at"] = null; next["created_at"] = Stamp; next["updated_at"] = Stamp; next["starred_on"] = null; next["reminded_for"] = null;
            if(source["subtasks"] is JsonArray)next["subtasks"]=new JsonArray(Subtasks(source).Select(s=>(JsonNode?)new JsonObject{["id"]=NewId(),["title"]=S(s,"title"),["completed"]=false,["order"]=N(s,"order")}).ToArray());
            var nextRepeat = Copy(repeat); nextRepeat["on"] = day.ToString("yyyy-MM-dd"); nextRepeat["streak"] = completed ? N(repeat, "streak") + 1 : 0; next["repeat"] = nextRepeat;
            if (DateTimeOffset.TryParse(S(source, "due_at"), out var time)) next["due_at"] = DateParser.Format(new DateTimeOffset(day.ToDateTime(TimeOnly.FromDateTime(time.DateTime)), time.Offset));
            Rows.Add(next);
            var order = Ids(flat["ids"]).ToList(); int at = order.IndexOf(S(source, "id")); if (at >= 0) { order.Insert(at + 1, S(next, "id")); flat["ids"] = IdArray(order); store.WriteObject("flat-order.json", flat); }
            return;
        }
    }
    internal void Maintain()
    {
        if (maintainedDay == Today) return;
        bool rollover = maintainedDay is not null;
        maintainedDay = Today;
        var expired = Tasks.Where(t => Active(t) && t["repeat"] is JsonObject r && string.CompareOrdinal(S(r,"on"),Today)<0).ToList();
        if (expired.Count == 0) { if (rollover) Changed?.Invoke(); return; }
        var snapshot = Copy(document);
        try
        {
            foreach (var row in expired)
            {
                row["deleted"] = true;
                Touch(row);
                Spawn(row,false,DateOnly.FromDateTime(DateTime.Today));
            }
            Checkpoint();
        }
        catch { RestoreDocument(snapshot); maintainedDay = rollover ? "" : null; throw; }
        RebuildIndexes();
        ScheduleChanged?.Invoke();
        BulkChanged?.Invoke();
        Changed?.Invoke();
    }
}
