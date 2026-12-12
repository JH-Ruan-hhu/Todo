using System.Text.Json;
using System.Text.Json.Nodes;

namespace TodoApp;

public sealed class DataStore
{
    public string DirectoryPath { get; }
    public JsonObject Settings { get; }
    public string? RecoveryNotice { get; private set; }
    private static readonly JsonSerializerOptions Format = new() { WriteIndented = true };

    public DataStore(string dir)
    {
        DirectoryPath = Path.GetFullPath(dir);
        Directory.CreateDirectory(DirectoryPath);
        if (string.IsNullOrWhiteSpace(Environment.GetEnvironmentVariable("TODO_DATA_DIR"))) ImportLegacy();
        Settings = ReadObject("settings.json", () => new JsonObject());
        if (!Settings.ContainsKey("edge_motion_revision"))
        {
            // The former 120 ms default adopts the new directional defaults.
            // Explicit animation-off / 80 / 200 ms choices remain in force.
            if (Get("edge_animation_ms", 120) == 120) Settings["edge_animation_ms"] = -1;
            Settings["edge_motion_revision"] = 2;
        }
        if (Get("edge_motion_revision",2) < 3)
        {
            // Only migrate the previous default. All other selections stay intact.
            if (Get("edge_hide_delay_ms",500)==500) Settings["edge_hide_delay_ms"]=300;
            Settings["edge_motion_revision"]=3;
        }
        var defaults = JsonNode.Parse("""
        {"view":"todo","window":null,"pinned":false,"last_briefing_date":null,"due_scan_skipped":[],"opacity":100,"hotkey":"Alt+Shift+T","collapse_mode":"desktop","dock":null,"autostart_wanted":null,"simple_mode":false,"quadrant_names":[],"grain":"standard","fullscreen_avoid":true,"dnd":false,"hide_from_alt_tab":false,"browser_state":{},"edge_reveal_delay_ms":0,"edge_hide_delay_ms":300,"edge_animation_ms":-1}
        """)!.AsObject();
        foreach (var pair in defaults) if (!Settings.ContainsKey(pair.Key)) Settings[pair.Key] = pair.Value?.DeepClone();
        Settings.Remove("auto_update"); Settings.Remove("skipped_version");
        SaveSettings();
    }

    public T Get<T>(string key, T fallback) => Settings[key] is JsonValue v && v.TryGetValue<T>(out var value) ? value : fallback;
    public void Set(string key, JsonNode? value)
    {
        var old = Settings[key]?.DeepClone(); bool existed = Settings.ContainsKey(key);
        Settings[key] = value?.DeepClone();
        try { SaveSettings(); } catch { if (existed) Settings[key] = old; else Settings.Remove(key); throw; }
    }
    public void SaveSettings() => WriteObject("settings.json", Settings);
    public string CreateBackup(string reason)
    {
        string safe = System.Text.RegularExpressions.Regex.Replace(reason, @"[^a-zA-Z0-9_.-]", "-");
        string directory = Path.Combine(DirectoryPath, "upgrade-backups", DateTime.Now.ToString("yyyyMMdd-HHmmssfff") + "-" + safe);
        Directory.CreateDirectory(directory);
        var hashes = new Dictionary<string,string>();
        foreach (string file in Directory.EnumerateFiles(DirectoryPath))
        {
            string name = Path.GetFileName(file);
            if (!name.EndsWith(".json",StringComparison.OrdinalIgnoreCase) && !name.EndsWith(".json.bak",StringComparison.OrdinalIgnoreCase) && name!="migration-complete") continue;
            string copy = Path.Combine(directory,name); File.Copy(file,copy);
            using var input = File.OpenRead(copy);
            hashes[name] = Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(input));
        }
        File.WriteAllText(Path.Combine(directory,"backup-manifest.json"),JsonSerializer.Serialize(hashes,Format));
        return directory;
    }
    public void WriteObject(string name, JsonNode data) => AtomicWrite(Path.Combine(DirectoryPath, name), data.ToJsonString(Format));
    public JsonObject ReadObject(string name, Func<JsonObject> missing)
    {
        string path = Path.Combine(DirectoryPath, name);
        if (!File.Exists(path)) return missing();
        try { return Read(path); }
        catch (Exception error) when (error is JsonException or InvalidDataException)
        {
            if (!File.Exists(path + ".bak")) throw new InvalidDataException($"{name} 无法读取，已保留原文件。", error);
            JsonObject recovered;
            try { recovered = Read(path + ".bak"); }
            catch (Exception backupError) { throw new InvalidDataException($"{name} 及其备份均无法读取，已停止保存以保护数据。", backupError); }
            File.Copy(path, path + ".broken-" + DateTime.UtcNow.ToString("yyyyMMddHHmmssfff"));
            File.Copy(path + ".bak", path, true);
            RecoveryNotice = $"{name} 已从备份恢复，损坏文件已另存。";
            return recovered;
        }
    }
    private static JsonObject Read(string path) => JsonNode.Parse(File.ReadAllText(path)) as JsonObject ?? throw new InvalidDataException("JSON 根节点必须是对象");
    public static void AtomicWrite(string path, string value)
    {
        string temp = path + ".tmp-" + Guid.NewGuid().ToString("N");
        try
        {
            using (var file = new FileStream(temp, FileMode.CreateNew, FileAccess.Write, FileShare.None, 4096, FileOptions.WriteThrough))
            using (var writer = new StreamWriter(file)) { writer.Write(value); writer.Flush(); file.Flush(true); }
            if (File.Exists(path)) File.Replace(temp, path, path + ".bak", true); else File.Move(temp, path);
        }
        finally { if (File.Exists(temp)) File.Delete(temp); }
    }
    private void ImportLegacy()
    {
        string marker = Path.Combine(DirectoryPath, "migration-complete");
        string original = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "com.misttodo.app");
        if (!Directory.Exists(original) || string.Equals(Path.GetFullPath(original), DirectoryPath, StringComparison.OrdinalIgnoreCase)) return;
        if (File.Exists(marker))
        {
            try
            {
                int recovered = MergeMissingLegacyTasks(Path.Combine(DirectoryPath,"tasks.json"),Path.Combine(original,"tasks.json"),Path.Combine(DirectoryPath,"migration-backups"));
                if(recovered>0)RecoveryNotice=$"已备份并找回原版中尚未迁移的 {recovered} 条任务，已有任务未覆盖。";
            }
            catch(Exception error) when(error is JsonException or InvalidDataException or IOException or UnauthorizedAccessException)
            { RecoveryNotice="原版任务补充迁移未完成，现有任务保持不变。"; }
            return;
        }
        var files = new[] { "tasks.json", "settings.json", "flat-order.json", "draft.json" }.Where(n => File.Exists(Path.Combine(original, n))).ToArray();
        if (files.Length == 0) return;
        string snapshot = Path.Combine(DirectoryPath, "migration-backups", DateTime.Now.ToString("yyyyMMdd-HHmmssfff"));
        Directory.CreateDirectory(snapshot);
        foreach (string name in files)
        {
            byte[] bytes = File.ReadAllBytes(Path.Combine(original, name));
            File.WriteAllBytes(Path.Combine(snapshot, name), bytes);
            var node = JsonNode.Parse(bytes);
            if (node is not JsonObject) throw new InvalidDataException($"原有 {name} 格式异常；迁移已停止，原数据未改变。");
            if (name == "tasks.json" && node["tasks"] is not JsonArray) throw new InvalidDataException("原有任务文件格式异常；原数据未改变。");
        }
        foreach (string name in files)
            if (!File.Exists(Path.Combine(DirectoryPath, name))) File.Copy(Path.Combine(snapshot, name), Path.Combine(DirectoryPath, name));
        AtomicWrite(marker, DateTimeOffset.Now.ToString("O"));
    }
    public static int MergeMissingLegacyTasks(string currentPath,string legacyPath,string backupsRoot)
    {
        if(!File.Exists(legacyPath))return 0;
        var legacy=Read(legacyPath);
        if(legacy["tasks"] is not JsonArray source)throw new InvalidDataException("原版任务列表格式异常");
        var current=File.Exists(currentPath)?Read(currentPath):new JsonObject{["version"]=2,["tasks"]=new JsonArray()};
        if(current["tasks"] is not JsonArray target)throw new InvalidDataException("当前任务列表格式异常");
        var ids=new HashSet<string>(StringComparer.Ordinal);
        foreach(var row in target)
            if(row is not JsonObject task || task["id"] is not JsonValue value || !value.TryGetValue<string>(out var id) || string.IsNullOrWhiteSpace(id) || !ids.Add(id))
                throw new InvalidDataException("当前任务 ID 异常");
        var missing=new List<JsonNode>();
        foreach(var row in source)
        {
            if(row is not JsonObject task || task["id"] is not JsonValue value || !value.TryGetValue<string>(out var id) || string.IsNullOrWhiteSpace(id))throw new InvalidDataException("原版任务 ID 异常");
            if(ids.Add(id))missing.Add(task.DeepClone());
        }
        if(missing.Count==0)return 0;
        string snapshot=Path.Combine(backupsRoot,"missing-tasks-"+DateTime.Now.ToString("yyyyMMdd-HHmmssfff"));Directory.CreateDirectory(snapshot);
        if(File.Exists(currentPath))File.Copy(currentPath,Path.Combine(snapshot,"todo-before.json"));
        File.Copy(legacyPath,Path.Combine(snapshot,"mist-original.json"));
        foreach(var row in missing)target.Add(row);
        AtomicWrite(currentPath,current.ToJsonString(Format));
        return missing.Count;
    }
}
