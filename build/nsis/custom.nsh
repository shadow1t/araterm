; araterm — إعدادات NSIS إضافية عند التثبيت/إزالة التثبيت:
;   1. قائمة سياق المستكشف "افتح في araterm هنا" (مجلد + خلفية المجلد)
;   2. إضافة مجلد التثبيت إلى PATH المستخدم ليعمل أمر `araterm` في أي cmd/PowerShell
;   3. تسجيل araterm كترمنال النظام الافتراضي (ويندوز 11+ Delegation) —
;      أي cmd/PowerShell/agy يفتح داخل araterm تلقائيًا بعد التثبيت

!define ARATERM_CLSID "{A4A7E11A-7E5A-4A11-8A7E-11A7E57A7E11}"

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

  ; --- تسجيل الترمنال الافتراضي للنظام (conhost delegation) ---
  WriteRegStr HKCU "Console\Delegation" "DelegationConsole" "${ARATERM_CLSID}"
  WriteRegStr HKCU "Console\Delegation" "DelegationTerminal" "${ARATERM_CLSID}"
  WriteRegStr HKLM "Software\Classes\CLSID\${ARATERM_CLSID}" "" "araterm"
  WriteRegStr HKLM "Software\Classes\CLSID\${ARATERM_CLSID}\LocalServer32" "" '"$INSTDIR\araterm.exe"'
!macroend

!macro customUnInstall
  DeleteRegKey HKLM "Software\Classes\Directory\shell\araterm"
  DeleteRegKey HKLM "Software\Classes\Directory\Background\shell\araterm"
  DeleteRegValue HKCU "Console\Delegation" "DelegationConsole"
  DeleteRegValue HKCU "Console\Delegation" "DelegationTerminal"
  DeleteRegKey HKLM "Software\Classes\CLSID\${ARATERM_CLSID}"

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
