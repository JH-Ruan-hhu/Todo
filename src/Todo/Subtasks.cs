using System.Text.Json.Nodes;

namespace TodoApp;

public sealed partial class TaskService
{
    static bool IsSubtaskCommand(string command)=>command is "create_subtask" or "rename_subtask" or "set_subtask_done" or "reorder_subtasks" or "delete_subtask" or "restore_subtask" or "set_subtasks_expanded";
    static IEnumerable<JsonObject> Subtasks(JsonObject task)=>task["subtasks"] is JsonArray rows?rows.OfType<JsonObject>().Where(s=>!B(s,"deleted")).OrderBy(s=>N(s,"order")):[];
    static void SetSubtaskTitle(JsonObject child,JsonObject args)
    {
        string title=Title(args);var parsed=DateParser.Parse(title);
        if(parsed is not null)
        {
            title=S(parsed,"title").Trim();if(title.Length==0)throw new InvalidOperationException("请输入子任务内容。");
            if(S(child,"due_at")!=S(parsed,"due_at"))child["reminded_for"]=null;
            child["due_at"]=parsed["due_at"]!.DeepClone();
        }
        child["title"]=title;
    }
    static string ChildNotificationId(JsonObject parent,JsonObject child)=>"subtask:"+Uri.EscapeDataString(S(parent,"id"))+":"+Uri.EscapeDataString(S(child,"id"));
    public (string Id,string? SubtaskId) NotificationTarget(string value)
    {
        string[] pieces=value.Split(':');if(pieces.Length==3&&pieces[0]=="subtask")return(Uri.UnescapeDataString(pieces[1]),Uri.UnescapeDataString(pieces[2]));
        return(value,null);
    }
    object InvokeSubtask(string command,JsonObject args)
    {
        JsonObject before=Copy(document);
        try
        {
            // Only root tasks can own children; no endpoint accepts a child as
            // a parent. Preserve all existing/unknown root and task fields.
            var parent=Require(args);
            if(command=="set_subtasks_expanded")parent["subtasks_expanded"]=B(args,"expanded");
            else
            {
                if(parent["subtasks"] is not null and not JsonArray)throw new InvalidDataException("子任务格式异常，已保留原数据。");
                if(parent["subtasks"] is null)parent["subtasks"]=new JsonArray();
                var rows=parent["subtasks"]!.AsArray();
                if(rows.Any(n=>n is not JsonObject)||rows.OfType<JsonObject>().Any(n=>string.IsNullOrWhiteSpace(S(n,"id")))||rows.OfType<JsonObject>().Select(n=>S(n,"id")).Distinct().Count()!=rows.Count)
                    throw new InvalidDataException("子任务 ID 异常，已停止保存。");
                if(command=="create_subtask")
                {
                    var added=new JsonObject{["id"]=NewId(),["completed"]=false,["order"]=rows.OfType<JsonObject>().Select(s=>N(s,"order")).DefaultIfEmpty().Max()+1};SetSubtaskTitle(added,args);rows.Add(added);
                    parent["subtasks_expanded"]=true;
                }
                else if(command=="reorder_subtasks")
                {
                    var active=Subtasks(parent).ToDictionary(s=>S(s,"id"),StringComparer.Ordinal);
                    string[] ids=Ids(args["ids"]);
                    if(args["ids"] is not JsonArray supplied||supplied.Count!=ids.Length||ids.Length!=active.Count||ids.Any(id=>!active.ContainsKey(id)))throw new InvalidOperationException("子任务只能在所属主任务内排序。");
                    int index=0;foreach(string id in ids)active[id]["order"]=++index;
                }
                else
                {
                    string id=S(args,"subtaskId");var child=rows.OfType<JsonObject>().FirstOrDefault(s=>S(s,"id")==id)??throw new InvalidOperationException("找不到所属子任务。");
                    if(command!="restore_subtask"&&B(child,"deleted"))throw new InvalidOperationException("子任务已删除。");
                    switch(command)
                    {
                        case "rename_subtask":SetSubtaskTitle(child,args);break;
                        case "set_subtask_done":child["completed"]=B(args,"completed");break;
                        case "delete_subtask":
                            var ordered=Subtasks(parent).ToArray();int at=System.Array.IndexOf(ordered,child);
                            child["deleted"]=true;child["undo_until"]=DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()+8000;
                            child["undo_next"]=at+1<ordered.Length?S(ordered[at+1],"id"):null;
                            child["undo_previous"]=at>0?S(ordered[at-1],"id"):null;break;
                        case "restore_subtask":
                            if(!B(child,"deleted")||child["undo_until"] is not JsonValue expiry||!expiry.TryGetValue<long>(out long until)||DateTimeOffset.UtcNow.ToUnixTimeMilliseconds()>until)throw new InvalidOperationException("撤销时间已过。");
                            var list=Subtasks(parent).ToList();int next=list.FindIndex(s=>S(s,"id")==S(child,"undo_next"));int previous=list.FindIndex(s=>S(s,"id")==S(child,"undo_previous"));
                            list.Insert(next>=0?next:previous>=0?previous+1:list.Count,child);int position=0;foreach(var item in list)item["order"]=++position;
                            child.Remove("deleted");child.Remove("undo_until");child.Remove("undo_next");child.Remove("undo_previous");break;
                    }
                }
            }
            if(!JsonNode.DeepEquals(before,document)){Touch(parent);store.WriteObject("tasks.json",document);Changed?.Invoke();}
            return Visible();
        }
        catch{document=before;throw;}
    }
}
