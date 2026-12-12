using System.Globalization;
using System.Text.Json.Nodes;
using System.Text.RegularExpressions;

namespace TodoApp;

/// <summary>Local Chinese date phrases recovered from the released client's contract.</summary>
public static class DateParser
{
    private const string Number = @"(?:\d{1,2}|[零〇一二两三四五六七八九十]{1,3})";
    private const string Period = @"(?:凌晨|午夜|半夜|清晨|早晨|早上|上午|中午|下午|傍晚|晚上|晚间|夜里|深夜|早|晚|晨)";
    private const string Clock = @"(?:(?<!\d)\d{1,2}[:：]\d{2}(?!\d)|(?<![\d零〇一二两三四五六七八九十百])" + Number + @"[点时](?:半|一刻|三刻|整|钟|\d{1,2}分?|[零〇一二两三四五六七八九十]{1,3}分)?(?![\d分]))";
    private static readonly Regex DatePhrase = new(@"(?:(?:下下|下|本|这)?(?:周|星期|礼拜)[一二三四五六日天]|大后天|后天|明天|今天|明儿|今儿|(?:今|明)(?:早上|早晨|晚上|早|晚|晨)|(?<!\d)\d{1,2}月\d{1,2}[日号]|(?<!\d)\d{1,2}/\d{1,2}(?=\s|$))", RegexOptions.Compiled);
    private static readonly Regex Relative = new(@"(?<![\d一二两三四五六七八九十百])(?<n>半|\d{1,3}|[一二两三四五六七八九十]{1,3})(?:个)?(?<half>半)?(?<unit>分钟|小时|钟头|天|周|星期)后", RegexOptions.Compiled);
    private static readonly Regex TimePhrase = new(@"(?<period>" + Period + @")?\s*(?<clock>" + Clock + ")", RegexOptions.Compiled);
    public static string Format(DateTimeOffset due) => due.ToString("yyyy-MM-dd'T'HH:mm:sszzz", CultureInfo.InvariantCulture);
    public static JsonObject? Make(string date, string time)
    {
        if (!DateOnly.TryParseExact(date, "yyyy-MM-dd", CultureInfo.InvariantCulture, DateTimeStyles.None, out var day)) return null;
        if (!Regex.IsMatch(time, @"^\d{1,2}:\d{1,2}$")) return null;
        var parts = time.Split(':');
        if (!int.TryParse(parts[0], out int hour) || !int.TryParse(parts[1], out int minute) || hour is < 0 or > 23 || minute is < 0 or > 59) return null;
        return Result("", "", Local(day.ToDateTime(new TimeOnly(hour, minute))), DateTimeOffset.Now);
    }
    public static JsonObject? Parse(string text) => Parse(text, DateTimeOffset.Now);
    public static JsonObject? Parse(string text, DateTimeOffset now)
    {
        if (string.IsNullOrWhiteSpace(text)) return null;
        Match dayMatch = DatePhrase.Match(text), relative = Relative.Match(text), timeMatch = TimePhrase.Match(text);
        int first = new[] { dayMatch.Success ? dayMatch.Index : int.MaxValue, relative.Success ? relative.Index : int.MaxValue, timeMatch.Success ? timeMatch.Index : int.MaxValue }.Min();
        if (first == int.MaxValue) return null;
        try
        {
            if (relative.Success && relative.Index == first)
                return ParseRelative(text, relative, now, relative.Index);
            DateTime date = now.Date;
            int start = first, end = first, hour = 9, minute = 0;
            bool ambiguousClock = false;
            bool explicitDay = dayMatch.Success && dayMatch.Index == first;
            string period = "";
            if (explicitDay)
            {
                string value = dayMatch.Value;
                end = dayMatch.Index + dayMatch.Length;
                if (value.StartsWith("今") || value.StartsWith("今天")) date = now.Date;
                else if (value.StartsWith("明")) date = now.Date.AddDays(1);
                else if (value == "后天") date = now.Date.AddDays(2);
                else if (value == "大后天") date = now.Date.AddDays(3);
                else if (value.Contains('月') || value.Contains('/'))
                {
                    var parts = Regex.Match(value, @"(\d{1,2})[月/](\d{1,2})");
                    int month = int.Parse(parts.Groups[1].Value), day = int.Parse(parts.Groups[2].Value);
                    date = new DateTime(now.Year, month, day); if (date.Date < now.Date) date = new DateTime(now.Year + 1, month, day);
                }
                else
                {
                    var match = Regex.Match(value, @"^(下下|下|本|这)?(?:周|星期|礼拜)([一二三四五六日天])$");
                    if (!match.Success) return null;
                    int weekday = "一二三四五六日天".IndexOf(match.Groups[2].Value, StringComparison.Ordinal) + 1; if (weekday == 8) weekday = 7;
                    int current = ((int)now.DayOfWeek + 6) % 7 + 1;
                    string prefix = match.Groups[1].Value;
                    int offset = weekday - current;
                    if (prefix == "下") offset += 7; else if (prefix == "下下") offset += 14; else if (prefix.Length == 0 && offset <= 0) offset += 7;
                    date = now.Date.AddDays(offset);
                }
                if (Regex.IsMatch(value, @"^(今|明)(早|晨)")) period = "早";
                else if (Regex.IsMatch(value, @"^(今|明)晚")) period = "晚";
                // Consecutive date words form one phrase in the original parser.
                while (DatePhrase.Match(text, end) is Match next && next.Success && next.Index == end) end += next.Length;
                Match followingRelative = Relative.Match(text, end);
                if (followingRelative.Success && string.IsNullOrWhiteSpace(text[end..followingRelative.Index])) return ParseRelative(text, followingRelative, now, start);
                string tail = text[end..];
                Match attachedTime = Regex.Match(tail, @"^\s*(?<period>" + Period + @")?\s*(?<clock>" + Clock + ")");
                if (attachedTime.Success)
                {
                    period = attachedTime.Groups["period"].Success ? attachedTime.Groups["period"].Value : period;
                    if (!ReadClock(attachedTime.Groups["clock"].Value, period, out hour, out minute)) return null;
                    ambiguousClock = period.Length == 0 && !attachedTime.Groups["clock"].Value.Contains(':') && !attachedTime.Groups["clock"].Value.Contains('：') && hour is >= 1 and <= 11;
                    end += attachedTime.Length;
                }
                else
                {
                    var attachedPeriod = Regex.Match(tail, @"^\s*(" + Period + ")");
                    if (attachedPeriod.Success) { period = attachedPeriod.Groups[1].Value; end += attachedPeriod.Length; }
                    hour = DefaultHour(period);
                    if (period.Length == 0 && date == now.Date) hour = Math.Min(23, now.Hour + 1);
                }
            }
            else
            {
                start = timeMatch.Index; end = timeMatch.Index + timeMatch.Length;
                period = timeMatch.Groups["period"].Value;
                if (!ReadClock(timeMatch.Groups["clock"].Value, period, out hour, out minute)) return null;
                ambiguousClock = period.Length == 0 && !timeMatch.Groups["clock"].Value.Contains(':') && !timeMatch.Groups["clock"].Value.Contains('：') && hour is >= 1 and <= 11;
            }
            if (ambiguousClock)
            {
                // Prefer a still-upcoming interpretation on the stated day.
                // Explicit "today" never silently becomes tomorrow.
                if (date.Date == now.Date)
                {
                    DateTimeOffset morning = Local(date.AddHours(hour).AddMinutes(minute));
                    if (morning <= now)
                    {
                        if (morning.AddHours(12) > now || explicitDay) hour += 12;
                        else { date = date.AddDays(1); if (hour <= 6) hour += 12; }
                    }
                }
                else if (hour <= 6) hour += 12;
            }
            // Consume the deadline suffix as part of the recognized phrase,
            // while leaving nouns such as 前台、前端 intact.
            Match deadline = Regex.Match(text[end..], @"^\s*(?:之前|以前|前)(?!台|端|景|置|沿|方)");
            if (deadline.Success) end += deadline.Length;
            var due = Local(date.AddHours(hour).AddMinutes(minute));
            if (!explicitDay && due <= now) due = due.AddDays(1);
            return Result(text, text[start..end].Trim(), due, now, start, end);
        }
        catch (ArgumentOutOfRangeException) { return null; }
        catch (FormatException) { return null; }
    }
    private static JsonObject? ParseRelative(string text, Match match, DateTimeOffset now, int start)
    {
        string number = match.Groups["n"].Value, unit = match.Groups["unit"].Value;
        double n = number == "半" ? .5 : ParseNumber(number);
        if (match.Groups["half"].Success)
        {
            if (number == "半" || unit is not ("小时" or "钟头")) return null;
            n += .5;
        }
        if (n <= 0 || n > 999 || number == "半" && unit is "天" or "周" or "星期") return null;
        DateTimeOffset due = unit switch { "分钟" => now.AddMinutes(n), "小时" or "钟头" => now.AddHours(n), "天" => Local(now.Date.AddDays(n).AddHours(9)), "周" or "星期" => Local(now.Date.AddDays(n * 7).AddHours(9)), _ => now };
        int end = match.Index + match.Length;
        return Result(text, text[start..end].Trim(), due, now, start, end);
    }
    private static bool ReadClock(string clock, string period, out int hour, out int minute)
    {
        hour = minute = 0;
        if (clock.Contains(':') || clock.Contains('：')) { var parts = clock.Split(':', '：'); hour = int.Parse(parts[0]); minute = int.Parse(parts[1]); }
        else
        {
            var match = Regex.Match(clock, "^(" + Number + @")[点时](?:(半|一刻|三刻|整|钟)|(" + Number + @")分?)?$");
            if (!match.Success) return false;
            hour = ParseNumber(match.Groups[1].Value);
            minute = match.Groups[3].Success ? ParseNumber(match.Groups[3].Value) : match.Groups[2].Value switch { "半" => 30, "一刻" => 15, "三刻" => 45, _ => 0 };
        }
        if (hour is < 0 or > 23 || minute is < 0 or > 59) return false;
        if (Regex.IsMatch(period, "凌晨|午夜|半夜") && hour == 12) hour = 0;
        else if (Regex.IsMatch(period, "晚上|晚间|夜里|深夜|晚") && hour is 0 or 12) hour = 24;
        else if (Regex.IsMatch(period, "下午|傍晚|晚上|晚间|夜里|深夜|晚") && hour < 12 || period == "中午" && hour is >= 1 and <= 3) hour += 12;
        return true;
    }
    private static int DefaultHour(string period) => period switch { "下午" => 15, "中午" => 12, "傍晚" => 18, "深夜" => 23, "午夜" or "半夜" => 24, "晚上" or "晚间" or "夜里" or "晚" => 19, "凌晨" or "清晨" => 6, _ => 9 };
    private static int ParseNumber(string value)
    {
        if (int.TryParse(value, out int number)) return number;
        int Digit(char c) => c == '两' ? 2 : c == '〇' ? 0 : "零一二三四五六七八九".IndexOf(c);
        if (value == "十") return 10;
        if (value.Contains('十')) { var parts = value.Split('十'); return (parts[0].Length == 0 ? 1 : Digit(parts[0][0])) * 10 + (parts[1].Length == 0 ? 0 : Digit(parts[1][0])); }
        return value.Length == 1 ? Digit(value[0]) : -1;
    }
    private static DateTimeOffset Local(DateTime date) => new(date, TimeZoneInfo.Local.GetUtcOffset(date));
    private static JsonObject Result(string text, string phrase, DateTimeOffset due, DateTimeOffset now, int start = 0, int end = 0)
    {
        int days = (due.Date - now.Date).Days;
        string day = days switch { 0 => "今天", 1 => "明天", 2 => "后天", _ => $"{due.Month}月{due.Day}日" };
        string title = text.Length == 0 ? "" : (text[..start].TrimEnd(' ', '，', ',', '。', ';', '；') + " " + text[end..].TrimStart(' ', '，', ',', '。', ';', '；')).Trim();
        return new JsonObject { ["phrase"] = phrase, ["due_at"] = Format(due), ["label"] = day + " " + due.ToString("HH:mm"), ["title"] = title };
    }
}
