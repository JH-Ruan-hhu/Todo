Unicode true
!include "MUI2.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"
!include "x64.nsh"
Name "Todo"
OutFile "${OUTPUT_FILE}"
InstallDir "$LOCALAPPDATA\Programs\Todo"
InstallDirRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Todo" "InstallLocation"
RequestExecutionLevel user
SetCompressor /SOLID lzma
SetCompressorDictSize 32
VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=2052 "ProductName" "Todo"
VIAddVersionKey /LANG=2052 "FileDescription" "Todo 安装程序"
VIAddVersionKey /LANG=2052 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=2052 "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=2052 "LegalCopyright" ""
!define MUI_ICON "${SOURCE_DIR}\src\Todo\app.ico"
!define MUI_UNICON "${SOURCE_DIR}\src\Todo\app.ico"
!define MUI_WELCOMEPAGE_TITLE "安装 Todo"
!ifdef UPGRADE
!define MUI_WELCOMEPAGE_TEXT "将已安装的 Todo v1.3.3 更新到 v${VERSION}，保留任务和设置。"
!else ifdef LITE
!define MUI_WELCOMEPAGE_TEXT "轻量版需要系统已安装 .NET 10 桌面运行时（x64）。如果没有，请使用完整安装包。"
!else
!define MUI_WELCOMEPAGE_TEXT "将安装 Todo。已有版本会覆盖更新，任务和设置保留。"
!endif
!define MUI_FINISHPAGE_RUN "$INSTDIR\Todo.exe"
!define MUI_FINISHPAGE_RUN_TEXT "启动 Todo"
!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "SimpChinese"
Var Isolated
Function .onInit
  SetShellVarContext current
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "Todo 需要 64 位 Windows。"
    Abort
  ${EndIf}
  StrCpy $Isolated "0"
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/ISOLATED" $R1
  ${IfNot} ${Errors}
    ReadEnvStr $R2 "TODO_DATA_DIR"
    ${If} $R2 == ""
      SetErrorLevel 5
      Abort
    ${EndIf}
    StrCpy $Isolated "1"
  ${EndIf}
FunctionEnd
Section "Todo" SEC_APP
!ifdef UPGRADE
  ; The patch never overwrites a fresh, Lite or different-version installation.
  ClearErrors
  GetDLLVersion "$INSTDIR\Todo.exe" $R3 $R4
  IfErrors wrong_base
  IntCmp $R3 0x00010003 0 wrong_base wrong_base
  IntCmp $R4 0x00030000 0 wrong_base wrong_base
  IfFileExists "$INSTDIR\coreclr.dll" 0 wrong_base
  IfFileExists "$INSTDIR\Todo.dll" 0 wrong_base
  IfFileExists "$INSTDIR\Microsoft.Web.WebView2.Core.dll" 0 wrong_base
  StrCpy $R5 "$INSTDIR\Todo.exe"
  Goto prepare
wrong_base:
  IfSilent +2
  MessageBox MB_OK|MB_ICONSTOP "此升级包需要已安装的 Todo v1.3.3 完整版。请改用新版完整安装包。"
  SetErrorLevel 6
  Abort
!else
!ifdef LITE
  IfFileExists "$INSTDIR\coreclr.dll" 0 lite_ok
  IfSilent +2
  MessageBox MB_OK|MB_ICONSTOP "已安装的 Todo 自带运行时。请使用对应的升级包或完整安装包。"
  SetErrorLevel 7
  Abort
lite_ok:
!endif
  InitPluginsDir
  SetOutPath "$PLUGINSDIR\app"
  File /r "${APP_DIR}\*"
  StrCpy $R5 "$PLUGINSDIR\app\Todo.exe"
!endif
prepare:
  ClearErrors
  ExecWait '"$R5" --prepare-install "$INSTDIR"' $R0
  IfErrors prepare_failed
!ifdef LITE
  ${If} $R0 < 0
    IfSilent +2
    MessageBox MB_OK|MB_ICONSTOP "轻量版需要 Windows x64 的 .NET 10 桌面运行时。也可以使用完整安装包。"
    SetErrorLevel 8
    Abort
  ${EndIf}
!endif
  ${If} $R0 != 0
    IfSilent prepare_failed
    MessageBox MB_RETRYCANCEL|MB_ICONINFORMATION "请先从系统托盘退出旧版 Todo，再继续安装。" IDRETRY prepare
prepare_failed:
    SetErrorLevel 2
    Abort
  ${EndIf}
  SetOutPath "$INSTDIR"
  SetOverwrite on
  File /r "${APP_DIR}\*"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  ${If} $Isolated != "1"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Todo" "DisplayName" "Todo"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Todo" "DisplayVersion" "${VERSION}"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Todo" "InstallLocation" "$INSTDIR"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Todo" "DisplayIcon" "$INSTDIR\Todo.exe"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Todo" "UninstallString" '$\"$INSTDIR\Uninstall.exe$\"'
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Todo" "QuietUninstallString" '$\"$INSTDIR\Uninstall.exe$\" /S'
    WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Todo" "EstimatedSize" ${INSTALL_SIZE_KB}
    WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Todo" "NoModify" 1
    WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Todo" "NoRepair" 1
    CreateShortcut "$SMPROGRAMS\Todo.lnk" "$INSTDIR\Todo.exe" "" "$INSTDIR\Todo.exe"
    CreateShortcut "$DESKTOP\Todo.lnk" "$INSTDIR\Todo.exe" "" "$INSTDIR\Todo.exe"
    ExecWait '"$INSTDIR\Todo.exe" --register-install' $R0
    ${If} $R0 != 0
      IfSilent integration_done
      MessageBox MB_ICONINFORMATION "Todo 已安装，开机启动设置未保存。可在 Todo 设置中重新开启。"
    ${EndIf}
  ${EndIf}
integration_done:
SectionEnd
Function un.onInit
  SetShellVarContext current
  StrCpy $Isolated "0"
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/ISOLATED" $R1
  ${IfNot} ${Errors}
    ReadEnvStr $R2 "TODO_DATA_DIR"
    ${If} $R2 == ""
      SetErrorLevel 5
      Abort
    ${EndIf}
    StrCpy $Isolated "1"
  ${EndIf}
FunctionEnd
Section "Uninstall"
  ExecWait '"$INSTDIR\Todo.exe" --prepare-install "$INSTDIR"' $R0
  ${If} $R0 != 0
    IfSilent un_failed
    MessageBox MB_ICONSTOP "请先从系统托盘退出 Todo，再卸载。"
un_failed:
    SetErrorLevel 2
    Abort
  ${EndIf}
  ${If} $Isolated != "1"
    ExecWait '"$INSTDIR\Todo.exe" --unregister-install' $R0
    Delete "$DESKTOP\Todo.lnk"
    Delete "$SMPROGRAMS\Todo.lnk"
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\Todo"
  ${EndIf}
  !include "${UNINSTALL_FILE}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
SectionEnd
