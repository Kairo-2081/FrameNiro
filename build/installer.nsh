; If FrameNiro changed how Windows locks, uninstalling puts it back. Reinstalls and updates leave it alone.
!macro customUnInstall
  ${GetParameters} $R8
  ClearErrors
  ${GetOptions} $R8 "/KEEP_APP_DATA" $R9
  ${If} ${Errors}
    ${IfNot} ${isUpdated}
      RMDir /r "$LOCALAPPDATA\FrameNiro\picture-model"
      ReadRegDWORD $R9 HKCU "Software\FrameNiro" "RemovedLockScreen"
      ReadRegDWORD $R8 HKCU "Software\FrameNiro" "AnswersLockKey"
      ${If} $R8 == 1
        ExecShellWait "runas" "$SYSDIR\WindowsPowerShell\v1.0\powershell.exe" "-NoProfile -NonInteractive -Command $\"Remove-ItemProperty 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\Personalization' NoLockScreen -ErrorAction SilentlyContinue; $$s=[Security.Principal.WindowsIdentity]::GetCurrent().User; $$k=[Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Software\Microsoft\Windows\CurrentVersion\Policies\System','ReadWriteSubTree','FullControl'); $$a=$$k.GetAccessControl('Access'); $$a.RemoveAccessRuleSpecific((New-Object Security.AccessControl.RegistryAccessRule($$s,'SetValue','Allow'))); $$k.SetAccessControl($$a); $$k.DeleteValue('DisableLockWorkstation',$$false)$\"" SW_HIDE
        DeleteRegKey HKCU "Software\FrameNiro"
      ${ElseIf} $R9 == 1
        ExecShellWait "runas" "$SYSDIR\reg.exe" 'delete "HKLM\SOFTWARE\Policies\Microsoft\Windows\Personalization" /v NoLockScreen /f /reg:64' SW_HIDE
        DeleteRegKey HKCU "Software\FrameNiro"
      ${EndIf}
    ${EndIf}
  ${EndIf}
  ClearErrors
!macroend
