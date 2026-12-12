using System.Text.Json.Nodes;

namespace TodoApp;

public sealed partial class TaskService
{
    private JsonObject NewTask(string title,int quadrant,int order,JsonNode? due) => new()
    {
        ["id"]=NewId(), ["title"]=title, ["quadrant"]=quadrant, ["order"]=order,
        ["status"]="todo", ["created_at"]=Stamp, ["updated_at"]=Stamp, ["completed_at"]=null,
        ["deleted"]=false, ["due_at"]=ValidDue(due), ["starred_on"]=null, ["reminded_for"]=null,
        ["note"]=null, ["repeat"]=null
    };

    private JsonObject CreateBatch(JsonObject args)
    {
        if (args["lines"] is not JsonArray lines || lines.Count<1)
            throw new InvalidOperationException("没有可添加的内容。");
        string mode=S(args,"mode");
        if (mode is not ("tasks" or "children" or "single"))
            throw new InvalidOperationException("未知的粘贴方式。");
        int quadrant=Quadrant(N(args,"quadrant")), order=maxOrder.GetValueOrDefault(quadrant);
        var added=new List<JsonObject>();
        var children=new JsonArray();
        var now=DateTimeOffset.Now;
        foreach (var line in lines)
        {
            string raw=line?.GetValue<string>().Trim() ?? "";
            if (raw.Length==0) continue;
            var parsed=mode=="single" ? null : DateParser.Parse(raw,now);
            string title=parsed is null || S(parsed,"title").Length==0 ? raw : S(parsed,"title");
            if (mode=="children")
            {
                children.Add(new JsonObject {
                    ["id"]=NewId(), ["title"]=title, ["order"]=children.Count+1,
                    ["completed"]=false, ["due_at"]=parsed?["due_at"]?.DeepClone(), ["reminded_for"]=null
                });
            }
            else added.Add(NewTask(title,quadrant,++order,parsed?["due_at"]));
        }
        if (mode=="children" && children.Count>0)
        {
            var parent=NewTask(Title(args),quadrant,++order,null);
            parent["subtasks"]=children;
            parent["subtasks_expanded"]=true;
            added.Add(parent);
        }
        if (added.Count==0 || (mode=="single" && added.Count!=1))
            throw new InvalidOperationException("请检查粘贴的内容。");
        int start=Rows.Count;
        try
        {
            foreach (var row in added) Rows.Add(row);
            SaveRows(added);
        }
        catch
        {
            while (Rows.Count>start) Rows.RemoveAt(Rows.Count-1);
            throw;
        }
        foreach (var row in added) { positions.Add(S(row,"id"),start++); IndexRow(row); }
        ScheduleChanged?.Invoke();
        return new JsonObject { ["addedTasks"]=Array(added), ["suggestions"]=Suggestions(added) };
    }
}
