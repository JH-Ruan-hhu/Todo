using System.Drawing.Text;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Security.Cryptography;

namespace TodoApp;

internal sealed class AppFonts : IDisposable
{
    readonly PrivateFontCollection collection = new();
    readonly string fontFile;
    readonly bool registered;
    internal Font Menu { get; }
    internal AppFonts():this(Path.Combine(Environment.GetEnvironmentVariable("TODO_DATA_DIR")??Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData),"Todo"),"fonts")){}
    internal AppFonts(string directory)
    {
        Directory.CreateDirectory(directory);fontFile=Path.Combine(directory,"MiSans-Regular.otf");
        var assembly=Assembly.GetExecutingAssembly();
        const string name="native/MiSans-Regular.otf";
        const string expected="8E9CAA6F34F27C6BAAD1ECF0058CC13E1801EFFF698BC23E6E0B095D9A9ED9CB";
        bool valid=false;if(File.Exists(fontFile)){using var existing=File.OpenRead(fontFile);valid=Convert.ToHexString(SHA256.HashData(existing))==expected;}
        if(!valid)
        {
            string temporary=fontFile+"."+Guid.NewGuid().ToString("N")+".tmp";
            try{using(var stream=assembly.GetManifestResourceStream(name)!)using(var output=File.Create(temporary))stream.CopyTo(output);File.Move(temporary,fontFile,true);}
            finally{if(File.Exists(temporary))File.Delete(temporary);}
        }
        // File-backed fonts let Windows share/reclaim the font data instead
        // of keeping large managed and unmanaged copies in every process.
        registered=AddFontResourceEx(fontFile,0x10,IntPtr.Zero)>0;
        collection.AddFontFile(fontFile);
        Menu = new Font(collection.Families[0], SystemFonts.MenuFont!.Size, FontStyle.Regular, GraphicsUnit.Point);
    }
    public void Dispose()
    {
        Menu.Dispose(); collection.Dispose();
        if(registered)RemoveFontResourceEx(fontFile,0x10,IntPtr.Zero);
    }
    [DllImport("gdi32.dll",CharSet=CharSet.Unicode)] static extern int AddFontResourceEx(string file,uint flags,IntPtr reserved);
    [DllImport("gdi32.dll",CharSet=CharSet.Unicode)] static extern bool RemoveFontResourceEx(string file,uint flags,IntPtr reserved);
}
