# araterm

**تيرمنال عربي أولًا — الكتابة والمخرجات معًا، سليمة دائمًا**
**Arabic-first terminal emulator — typing and output, both correct**

[![Node CI](https://github.com/shadow1t/araterm/actions/workflows/ci.yml/badge.svg)](https://github.com/shadow1t/araterm/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![powered by arafix](https://img.shields.io/badge/powered%20by-arafix-7aa2f7.svg)](https://github.com/shadow1t/arafix)

<div dir="rtl">

## الوعد

اكتب عربيًا في أي وقت — **يظهر متصلًا واضحًا فورًا**. وشغّل أي أمر أو أداة AI —
**مخرجاتها العربية سليمة**. لا أنابيب، لا استدعاء أدوات، لا انتظار.

كيف؟ في araterm **نحن من يرسم الشاشة**: كل حرف — سواء صدى ما تكتبه أو مخرجات
البرامج — يعبر محاكي VT ثم يُعرض في صفحة نملكها بالكامل، والمتصفح (Chromium)
يشكّل العربية ويطبق BiDi أصلًا — لكن فقط داخل تيرمنال يفتح الباب له. محرك
[arafix](https://github.com/shadow1t/arafix) يحسب المواضع البصرية (المؤشر)
بما يطابق خوارزمية المتصفح. هذا ما عجزت عنه أدوات الأنابيب للأبد، لأنها
لا تملك الرسم — أما التيرمنال فيملكه.

## المعمارية

```
لوحة المفاتيح ──┐
                ├─> node-pty (cmd/pwsh/bash) ──> @xterm/headless (محاكي VT)
   البرامج ─────┘            │
                              v
                     core/painter.js + محرك arafix
                     (خلايا → مقاطع منطقية بأنماطها + مواضع بصرية للمؤشر)
                              │
                              v
                     النافذة (Electron/Chromium) — عربي سليم
```

- **@xterm/headless** (محرك Terminal في VS Code) يفكك كل متتاليات VT: ألوان،
  مؤشر، تمرير، تحكم — بلا تنفيذ جزئي هش من عندنا.
- **node-pty** يشغّل صدفتك الحقيقية (ConPTY في ويندوز / PTY في لينكس وماك).
- **محرك arafix** — قلب الحساب — يبني المقاطع المنطقية (نص بأنماطه كما هو)،
  بينما يتكفل Chromium بالتشكيل والاتجاه، ويحسب arafix الترتيب البصري
  المطابق لوضع المؤشر على مستوى العنقود.

## الحالة: v0.1 — نموذج أولي يعمل

**ما يعمل الآن:**
- ✅ صدفة حقيقية (CMD/PowerShell في ويندوز، bash/zsh في لينكس وماك)
- ✅ **الكتابة العربية تظهر متصلة ومرتبة فورًا** (الهدف الأساسي)
- ✅ مخرجات أي برنامج تُعرض مصححة — مع الحفاظ على الألوان والأنماط
- ✅ مؤشر وامضاء بموضعه البصري الصحيح تقريبًا (على مستوى العنقود)
- ✅ سجل رجوع بعجلة الفأرة (scrollback)
- ✅ نسخ (تحديد نص عادي) ولصق (Ctrl+V)
- ✅ **لصق مضوّق (bracketed paste)**: أدوات AI التي تفعّله تستقبل عدة أسطر
  كمدخل واحد بدل تنفيذ كل سطر كأمر — أساسي مع claude/aichat وأمثالها
- ✅ **عنوان النافذة (OSC 0/2)**: أدوات AI تعرض عنوانها في شريط araterم
- ✅ محارف عريضة وإيموجي بعرض صحيح في حساب المؤشر
- ✅ أساسيات المفاتيح: أسهم، Enter، Backspace، Tab، Ctrl+C/D/L/Z…
- ✅ اختبارات وحدية للراسمة (node --test)

**قيد معروف في v0.1 (بصدق):**
- ⚠️ تطبيقات الشاشة الكاملة (vim/htop) قد تتشوش عناصرها العربية — إعادة الترتيب
  مصممة للأسطر النصية أساسًا؛ توافق TUI عنصر قائمة في الخارطة.
- ⚠️ الأحرف العريضة (CJK) تُعامل بعرض خلية واحدة في حساب المؤشر.

## التشغيل

```bash
git clone https://github.com/shadow1t/araterm.git
cd araterm
npm install
npm start        # أو: npx electron .
```

### كتثبيت أداة في النظام (مستحسن)

بعد `npm install` مرّة واحدة، شغّل الأمر ليعمل من أي مكان:

```bash
npm link         # يضع أمر `araterm` في PATH النظام
```

الآن في **أي cmd أو PowerShell** اكتب:

```cmd
araterm              :: يفتح araterm في المجلد الحالي
araterm D:\projects :: أو أي مجلد آخر
```

أو ثبّت نسخة الويندوز (`Setup.exe` من [Releases](https://github.com/shadow1t/araterm/releases)):
المثبت يضع اختصارًا في قائمة ابدأ، ويضيف `araterm` إلى PATH، ويضيف قائمة سياق "افتح في araterm هنا" بالزر الأيمن في أي مجلد،
**ويسجله تيرمنال النظام الافتراضي** (ويندوز 11+) — أي نافذة cmd أو PowerShell أو أداة AI تفتح داخل araterm مباشرة.

المتطلبات: Node.js ≥ 18 + ويندوز 10+ (ConPTY) أو macOS أو لينكس.
في ويندوز قد يحتاج `node-pty` أدوات بناء Visual Studio Build Tools إن لم تنزل
نسخته المجمعة مسبقًا (npm يفعل ذلك تلقائيًا غالبًا).

## خارطة الطريق

- [x] v0.2: **مثبت ويندوز** — GitHub Actions يبني `Setup.exe` تلقائيًا (شغّل
  "Windows installer" من تبويب [Actions](https://github.com/shadow1t/araterm/actions)،
  ثم نزّل الملف من صفحة المهمة — أو من [Releases](https://github.com/shadow1t/araterm/releases)
  عند وسم إصدار `v*`) + لصق مضوّق + عنوان OSC + إيموجي/محارف عريضة
- [ ] v0.3: تبويبات + خطوط قابلة للضبط + توافق TUI (vim/htop) — وضع "BiDi خام"
- [ ] v0.4: إعدادات (ثيمات، خط، صدفة افتراضية — PowerShell بدل cmd) + حفظ الجلسة
- [ ] v0.5: بناء لينكس (AppImage/deb) في نفس الـ CI + حزمة snap
- [x] **أمر `araterm` من أي تيرمنال** — `npm link` يضع الأمر في PATH،
  والمثبت يضيف PATH + قائمة سياق "افتح في araterm هنا"؛
  والصدفة تفتح في المجلد الذي أُطلق منه الأمر
- [x] v1.0: **التيرمنال الافتراضي لويندوز 11** — بعد التثبيت، أي cmd أو PowerShell
  أو أي أداة AI (مثل `agy`) تفتح تلقائيًا داخل araterm عبر تسجيل conhost delegation —
  دون كتابة أي أمر. من التطوير: `araterm --set-default-terminal` (و `--unset-default-terminal` للإلغاء)
  وعلى لينكس يسجله كتيرمنال افتراضي عبر GNOME gsettings أو xdg-terminal-exec
## لماذا هذا المشروع؟

لأن Windows Terminal لا يطبق BiDi حتى اليوم، وkitty كذلك، ومستخدم العربية
يظل مهمّشًا في التيرمنالات منذ عقود. araterm مبني ليكون **تيرمنالًا يضع
العربية في المقام الأول** — لا إضافة لاحقة.

## الترخيص

[MIT](LICENSE) © 2026 Rasheed (shadow1t)

</div>

---

## English

**araterm** is an Arabic-first terminal: typed Arabic and program output both
render correctly, because araterm owns the rendering pipeline. Rows are emitted
in logical order with their styles and Chromium's own shaping + BiDi (UAX #9)
renders them, while the [arafix](https://github.com/shadow1t/arafix) engine
computes the matching visual order for cluster-level cursor placement.

Stack: Electron + node-pty + @xterm/headless (the VS Code terminal engine) +
arafix as the text core. Status: **v0.1 prototype** — real shell, correct typed
echo, colors preserved through reordering, cluster-level cursor, scrollback,
copy/paste. Known limits: full-screen TUI apps (vim/htop) and wide CJK cursor
metrics are on the roadmap.

```bash
npm install && npm start
```

License: [MIT](LICENSE) © 2026 Rasheed (shadow1t)
