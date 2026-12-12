using System.Text.Json;
using System.Text.Json.Nodes;
using TodoApp;

static void Check(bool test, string label)
{
    if (!test) throw new Exception(label);
    Console.WriteLine("PASS " + label);
}

string root = Directory.CreateTempSubdirectory("Todo-delta-").FullName;
Environment.SetEnvironmentVariable("TODO_DATA_DIR",root);
try
{
    string file = Path.Combine(root,"tasks.json");
    string overlay = Path.Combine(root,"tasks.pending.json");
    string past = DateParser.Format(DateTimeOffset.Now.AddMinutes(-5));
    string future = DateParser.Format(DateTimeOffset.Now.AddHours(2));
    var seed = new {
        version=2, unknown=42,
        tasks=Enumerable.Range(0,4020).Select(i=>new {
            id="t"+i, title="old", status=i<20?"todo":"done", order=i+1,
            due_at=i<2?past:i==2?future:null, extra=i,
            subtasks=i==0?new[]{new{id="child",title="part",due_at=past,completed=false}}:null
        })
    };
    string original = JsonSerializer.Serialize(seed);
    File.WriteAllText(file,original);
    var service = new TaskService(new DataStore(root));
    int refreshes=0;
    service.Changed += ()=>refreshes++;
    JsonObject Change(string cmd,JsonObject args) => (JsonObject)service.Invoke(cmd,args)!;
    int reschedules=0;
    service.ScheduleChanged += ()=>reschedules++;
    var delta = Change("rename_task",new(){["id"]="t0",["title"]="edited"});
    Check(delta["taskDelta"]!["extra"]!.GetValue<int>()==0 && refreshes==0,"one-row response without an echo");
    Check(File.ReadAllText(file)==original && new FileInfo(overlay).Length<4096,"small edit leaves snapshot untouched");
    Check(reschedules==0,"unrelated title edit does not restart the reminder timer");
    var suggestion=Change("rename_task",new(){["id"]="t7",["title"]="明天上午十点交报告"});
    Check(suggestion["suggestion"]?["due_at"] is not null,"delta supplies its own time hint");
    var view=Change("list_tasks",new(){["includeView"]=true});
    Check(view["taskRows"]!.AsArray().Count==4020 && view["suggestions"]!.AsArray().Count==1 &&
          view["upcoming"]!.AsArray().Count==0,"single view snapshot with suggestions");
    service.Invoke("skip_due_scan",new(){["ids"]=new JsonArray("t7")});
    Check(Change("set_note_task",new(){["id"]="t7",["text"]="test"})["suggestion"] is null,"ignored hint stays ignored");
    try { Change("rename_task",new(){["id"]="t7",["title"]="bad",["dueAt"]="invalid"}); throw new Exception("invalid time accepted"); }
    catch (InvalidOperationException) { }
    Check(Change("set_note_task",new(){["id"]="t7",["text"]=""})["taskDelta"]!["title"]!.GetValue<string>()=="明天上午十点交报告","failed combined edit rolls back");
    var combined=Change("rename_task",new(){["id"]="t7",["title"]="交报告",["dueAt"]=future});
    Check(combined["taskDelta"]!["due_at"]!.GetValue<string>()==future && combined["suggestion"] is null,
        "one write for title and parsed time");
    Check(Change("set_repeat_task",new(){["id"]="t7",["rule"]=new JsonObject{["rule"]="daily"}})["taskDelta"] is not null &&
          Change("stop_repeat_task",new(){["id"]="t7"})["taskDelta"] is not null &&
          File.ReadAllText(file)==original && reschedules==0,"editing a repeat rule stays local");
    var child = Change("rename_subtask",new(){["id"]="t0",["subtaskId"]="child",["title"]="renamed"});
    Check(child["taskDelta"]!["subtasks"]![0]!["title"]!.GetValue<string>()=="renamed" && refreshes==0,"child delta");
    try { Change("complete_task",new(){["id"]="t0"}); throw new Exception("missing confirmation"); }
    catch (InvalidOperationException) { }
    var sent = new List<string>();
    service.CheckReminders((id,_)=>{sent.Add(id);return true;});
    Check(sent.Count==3 && sent.Contains("subtask:t0:child") && service.NextReminder==DateTimeOffset.Parse(future),"tied deadlines and child delivery after rollback");
    Check(JsonNode.Parse(File.ReadAllText(overlay))!["rows"]!.AsArray().Count==3,"coalesced delivery saves two parents alongside the previous edit");
    service = new TaskService(new DataStore(root)); // restart without Flush
    service.CheckReminders((_,_)=>throw new Exception("duplicate delivery"));
    Check(service.NotificationTaskIds.Count()==3,"restart replays reminder markers");
    service.RetryNotification("t1");
    service.CheckReminders((_,_)=>false);
    Check(service.NextReminder==DateTimeOffset.Parse(past),"failed delivery stays pending");
    Change("delete_task",new(){["id"]="t1"});
    Check(service.NextReminder==DateTimeOffset.Parse(future),"delete cancels next wake");
    Change("restore_task",new(){["id"]="t1"});
    Change("set_due_task",new(){["id"]="t1",["dueAt"]=null});
    Check(service.NextReminder==DateTimeOffset.Parse(future),"clearing due removes scheduled entry");
    int patches=0;
    service.RowChanged += row => { if (row["taskDelta"] is not null) patches++; };
    service.Changed += ()=>refreshes++;
    var needs = service.DueStamp("subtask:t0:child")!;
    Check(!service.ApplyNotification("subtask:t0:child","done","stale"),"reject stale action");
    Check(service.ApplyNotification("subtask:t0:child","10",needs) &&
        service.NextReminder<DateTimeOffset.Now.AddMinutes(11),"child snooze");
    Check(service.ApplyNotification("t0","tomorrow",past) && !service.NotificationTaskIds.Any(),"parent snooze");
    Change("set_due_task",new(){["id"]="t3",["dueAt"]=past});
    Change("set_due_task",new(){["id"]="t4",["dueAt"]=past});
    service.CheckReminders((_,_)=>true);
    Check(service.ApplyNotification("t3","done",past) && !service.ApplyNotification("t3","done",past),"complete action is idempotent");
    Check(service.ApplyNotification("t4","60",past) && !service.NotificationTaskIds.Any(),"one-hour reminder action");
    Check(patches==4 && refreshes==0,"four notification actions send four deltas without a full refresh");
    string stale = File.ReadAllText(overlay);
    Change("rename_task",new(){["id"]="t0",["title"]="newest"});
    service.Flush();
    Check(!File.Exists(overlay) && File.Exists(file+".bak"),"checkpoint and backup");
    File.WriteAllText(overlay,stale); // simulate a crash just after replacing the base
    service = new TaskService(new DataStore(root));
    var all = (JsonArray)service.Invoke("list_tasks",new())!;
    Check(all.Count==4020 && all[0]!["title"]!.GetValue<string>()=="newest" && JsonNode.Parse(File.ReadAllText(file))!["unknown"]!.GetValue<int>()==42,"stale overlay ignored, unknown fields retained");
    for (int i=0;i<64;++i) Change("set_note_task",new(){["id"]="t"+i,["text"]="note"});
    Check(!File.Exists(overlay),"bounded checkpoint");
    var group=Change("create_batch",new(){["mode"]="children",["title"]="Review",["lines"]=new JsonArray("明天上午十点交报告","检查图表")});
    var created=group["addedTasks"]![0]!;
    Check(created["subtasks"]!.AsArray().Count==2 && created["subtasks"]![0]!["due_at"] is not null,"batch children and local time");
    var batch=Change("create_batch",new(){["mode"]="tasks",["lines"]=new JsonArray("修图","校对")});
    Check(batch["addedTasks"]!.AsArray().Count==2,"independent items");
    var raw=Change("create_batch",new(){["mode"]="single",["lines"]=new JsonArray("1. a\n2. b")});
    Check(raw["addedTasks"]![0]!["title"]!.GetValue<string>()=="1. a\n2. b","literal paste");
    service.Flush();
    Directory.CreateDirectory(overlay);
    try { Change("rename_task",new(){["id"]="t0",["title"]="lost"}); throw new Exception("write failure expected"); }
    catch (Exception ex) when (ex is IOException or UnauthorizedAccessException) { }
    var after = (JsonArray)service.Invoke("list_tasks",new())!;
    Check(after[0]!["title"]!.GetValue<string>()=="newest","failed write rolls back");
}
finally { Directory.Delete(root,true); }
