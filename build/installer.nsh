; If FrameNiro removed the Windows lock screen, uninstalling puts it back. Reinstalls and updates leave it alone.
!macro customUnInstall
  ${GetParameters} $R8
  ClearErrors
  ${GetOptions} $R8 "/KEEP_APP_DATA" $R9
  ${If} ${Errors}
    ${IfNot} ${isUpdated}
      ReadRegDWORD $R9 HKCU "Software\FrameNiro" "RemovedLockScreen"
      ${If} $R9 == 1
        ExecShellWait "runas" "$SYSDIR\reg.exe" 'delete "HKLM\SOFTWARE\Policies\Microsoft\Windows\Personalization" /v NoLockScreen /f /reg:64' SW_HIDE
        DeleteRegKey HKCU "Software\FrameNiro"
      ${EndIf}
    ${EndIf}
  ${EndIf}
  ClearErrors
!macroend
