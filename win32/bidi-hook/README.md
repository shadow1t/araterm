# bidi-hook — خطاف تجريبي لـ conhost (Windows)

**تحذير صارم:** هذا الكود **تجريبي وغير مختبر** على نسخ Windows المختلفة. الـ DLL
تُحمَّل داخل `conhost.exe` (عملية نظام) — أي خطأ في الـ hook قد يسبب crash
لكل نوافذ console في النظام. استخدمه على جهازك على مسؤوليتك الكاملة.

## الفكرة

تُسجَّل الـ DLL عبر `AppInit_DLLs` فتُحمَّل داخل كل process التي تستخدم user32،
 لكنها لا تفعل شيئًا إلا داخل `conhost.exe`. هناك تعديل IAT لدوال `ExtTextOutW`
و `TextOutW` في gdi32، وقبل الرسم تعيد ترتيب مقاطع العربية (BiDi مبسّط) حتى
 يرسم النص بالترتيب الصحيح.

## البناء (على جهاز Windows)

```powershell
cl /LD /EHsc bidi_hook.cpp /link /DLL /OUT:bidi_hook.dll
```

## التثبيت / الإزالة (Admin)

```powershell
powershell -ExecutionPolicy Bypass -File install.ps1     # ثم REBOOT
powershell -ExecutionPolicy Bypass -File uninstall.ps1   # للإزالة + REBOOT
```

## Reality check

- مسار رسم conhost في Windows 11 قد لا يمر عبر GDI — قد لا يعمل الـ hook هناك.
- كل تحديث Windows قد يكسر الـ hook.
- الـ Path الموصى به يظل: تسجيل araterm كترمنال افتراضي (delegation) — موثوق ومدعوم.
