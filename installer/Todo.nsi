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
!define MUI_WELCOMEPAGE_TEXT "将安装 Todo。已有版本会覆盖更新，任务和设置保留。"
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
  InitPluginsDir
  SetOutPath "$PLUGINSDIR\app"
  File /r "${APP_DIR}\*"
prepare:
  ExecWait '"$PLUGINSDIR\app\Todo.exe" --prepare-install "$INSTDIR"' $R0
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
