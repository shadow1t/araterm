; araterm — إعدادات NSIS إضافية عند التثبيت/إزالة التثبيت:
;   1. قائمة سياق المستكشف "افتح في araterm هنا" (مجلد + خلفية المجلد)
;   2. إضافة مجلد التثبيت إلى PATH المستخدم ليعمل أمر `araterm` في أي cmd/PowerShell

!macro customInstall
  ; --- قائمة سياق المستكشف ---
  WriteRegStr HKLM "Software\Classes\Directory\shell\araterm" "MUIVerb" "افتح في araterm هنا"
  WriteRegStr HKLM "Software\Classes\Directory\shell\araterm" "Icon" "$INSTDIR\araterm.exe"
  WriteRegStr HKLM "Software\Classes\Directory\shell\araterm\command" "" '"$INSTDIR\araterm.exe" "%V"'

  WriteRegStr HKLM "Software\Classes\Directory\Background\shell\araterm" "MUIVerb" "افتح في araterm هنا"
  WriteRegStr HKLM "Software\Classes\Directory\Background\shell\araterm" "Icon" "$INSTDIR\araterm.exe"
  WriteRegStr HKLM "Software\Classes\Directory\Background\shell\araterm\command" "" '"$INSTDIR\araterm.exe" "%V"'

  ; --- إضافة مجلد التثبيت إلى PATH المستخدم ---
  ReadRegStr $R0 HKCU "Environment" "Path"
  ${StrStr} $R1 $R0 "$INSTDIR"
  ${If} $R1 == ""
    ${If} $R0 == ""
      WriteRegStr HKCU "Environment" "Path" "$INSTDIR"
    ${Else}
      WriteRegStr HKCU "Environment" "Path" "$R0;$INSTDIR"
    ${EndIf}
    SendMessage ${HWND_BROADCAST} ${WM_SETTINGCHANGE} 0 "STR:Environment" /TIMEOUT=5000
  ${EndIf}
!macroend

!macro customUnInstall
  DeleteRegKey HKLM "Software\Classes\Directory\shell\araterm"
  DeleteRegKey HKLM "Software\Classes\Directory\Background\shell\araterm"

  ; --- إزالة مجلد التثبيت من PATH المستخدم ---
  ReadRegStr $R0 HKCU "Environment" "Path"
  ${StrRep} $R1 $R0 "$INSTDIR;" ""
  ${StrRep} $R1 $R1 ";$INSTDIR" ""
  ${StrRep} $R1 $R1 "$INSTDIR" ""
  ${If} $R1 != $R0
    WriteRegStr HKCU "Environment" "Path" "$R1"
    SendMessage ${HWND_BROADCAST} ${WM_SETTINGCHANGE} 0 "STR:Environment" /TIMEOUT=5000
  ${EndIf}
!macroend
