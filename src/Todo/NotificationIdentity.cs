using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Text;

namespace TodoApp;

// Sender identity/activation metadata only. Notification delivery uses WinRT.
internal static class NotificationIdentity
{
    internal static string Register(string appId,Guid activator,string executable)
    {
        Marshal.ThrowExceptionForHR(SetCurrentProcessExplicitAppUserModelID(appId));
        string name=appId==WindowsNotifications.DefaultAppId?"Todo":appId;
        string path=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs),name+".lnk");
        object link=new ShellLink();
        try
        {
            var shell=(IShellLink)link;shell.SetPath(executable);shell.SetWorkingDirectory(Path.GetDirectoryName(executable)!);
            shell.SetDescription("Todo");shell.SetIconLocation(executable,0);
            var properties=(IPropertyStore)link;
            var key=new PropertyKey(new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"),5);
            var value=new PropVariant{Type=31,Pointer=Marshal.StringToCoTaskMemUni(appId)};
            try{properties.SetValue(ref key,ref value);}finally{PropVariantClear(ref value);}
            key=new PropertyKey(key.Format,26);value=new PropVariant{Type=72,Pointer=Marshal.AllocCoTaskMem(16)};
            Marshal.StructureToPtr(activator,value.Pointer,false);
            try{properties.SetValue(ref key,ref value);}finally{PropVariantClear(ref value);}
            properties.Commit();((IPersistFile)link).Save(path,true);
            return path;
        }
        finally{Marshal.FinalReleaseComObject(link);}
    }
    [StructLayout(LayoutKind.Sequential)]struct PropertyKey(Guid format,uint id){public Guid Format=format;public uint Id=id;}
    [StructLayout(LayoutKind.Explicit,Size=24)]struct PropVariant{[FieldOffset(0)]public ushort Type;[FieldOffset(8)]public IntPtr Pointer;}
    [ComImport,Guid("00021401-0000-0000-C000-000000000046")]class ShellLink{}
    [ComImport,Guid("000214F9-0000-0000-C000-000000000046"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]interface IShellLink
    {
        void GetPath([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder path,int length,IntPtr findData,uint flags);
        void GetIDList(out IntPtr list);void SetIDList(IntPtr list);
        void GetDescription([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder value,int length);void SetDescription([MarshalAs(UnmanagedType.LPWStr)]string value);
        void GetWorkingDirectory([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder value,int length);void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)]string value);
        void GetArguments([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder value,int length);void SetArguments([MarshalAs(UnmanagedType.LPWStr)]string value);
        void GetHotkey(out short key);void SetHotkey(short key);void GetShowCmd(out int command);void SetShowCmd(int command);
        void GetIconLocation([Out,MarshalAs(UnmanagedType.LPWStr)]StringBuilder value,int length,out int index);void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)]string value,int index);
        void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)]string value,uint reserved);void Resolve(IntPtr window,uint flags);void SetPath([MarshalAs(UnmanagedType.LPWStr)]string value);
    }
    [ComImport,Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]interface IPropertyStore
    {
        void GetCount(out uint count);void GetAt(uint index,out PropertyKey key);void GetValue(ref PropertyKey key,out PropVariant value);
        void SetValue(ref PropertyKey key,ref PropVariant value);void Commit();
    }
    [DllImport("shell32.dll",CharSet=CharSet.Unicode)]static extern int SetCurrentProcessExplicitAppUserModelID(string id);
    [DllImport("ole32.dll")]static extern int PropVariantClear(ref PropVariant value);
}
