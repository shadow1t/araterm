'use strict';

/**
 * اختبارات بنية المشروع — تحرس من أخطاء لا تظهر إلا في Electron الحقيقي.
 * (درس 2026-11-14: preload.js رُفض بـ ERR_REQUIRE_ESM لأن type:module،
 * فماتت النافذة بصمت على جهاز المستخدم بينما CI كله أخضر)
 */

import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'));

test('preload بامتداد .cjs — Electron يحمّله بـ require() ولا يقبل ESM', () => {
  const mainSrc = readFileSync(path.join(root, 'main.js'), 'utf8');
  const m = /preload:\s*path\.join\(__dirname,\s*'([^']+)'\)/.exec(mainSrc);
  assert.ok(m, 'main.js يجب أن يحدد preload عبر path.join(__dirname, ...)');
  assert.match(m[1], /\.cjs$/,
    `ملف الـ preload "${m[1]}" يجب أن ينتهي بـ .cjs — وإلا رفضه Electron (ERR_REQUIRE_ESM) عند type:module`);
  assert.ok(existsSync(path.join(root, m[1])), `الملف ${m[1]} غير موجود في المستودع`);
});

test('preload.cjs كود CommonJS صرف (لا import/export علوي)', () => {
  const src = readFileSync(path.join(root, 'preload.cjs'), 'utf8');
  assert.doesNotMatch(src, /^\s*import\s/m, 'preload.cjs لا يجوز أن يحوي import علويًا');
  assert.doesNotMatch(src, /^\s*export\s/m, 'preload.cjs لا يجوز أن يحوي export علويًا');
  assert.match(src, /require\('electron'\)/, 'يجب أن يستخدم require()');
});

test('bin/araterm.js موجود ومعرّف في package.json — أمر araterm بعد التثبيت', () => {
  assert.ok(pkg.bin && pkg.bin.araterm, 'package.json يجب أن يعرّف bin.araterm');
  const binPath = path.join(root, pkg.bin.araterm);
  assert.ok(existsSync(binPath), `ملف الأمر ${pkg.bin.araterm} غير موجود`);
  const binSrc = readFileSync(binPath, 'utf8');
  assert.match(binSrc, /^#!\/usr\/bin\/env node/, 'ملف الأمر يجب أن يبدأ بـ shebang');
  assert.match(binSrc, /spawn\(/, 'ملف الأمر يجب أن يطلق عملية Electron');
});

test('main.js يحدد مجلد انطلاق الصدفة من المعاملات أو cwd', () => {
  const mainSrc = readFileSync(path.join(root, 'main.js'), 'utf8');
  assert.match(mainSrc, /function resolveStartDir\(/, 'main.js يجب أن يحوي resolveStartDir');
  assert.match(mainSrc, /process\.cwd\(\)/, 'resolveStartDir يجب أن يستخدم process.cwd() كخيار ثانٍ');
  assert.match(mainSrc, /cwd:\s*startDir/, 'الـ pty يجب أن ينطلق في startDir لا في homedir دائمًا');
});

test('core/delegation.js يعرّف CLSID صالح لتسجيل الترمنال الافتراضي', () => {
  const p = path.join(root, 'core', 'delegation.js');
  assert.ok(existsSync(p), 'core/delegation.js غير موجود');
  const src = readFileSync(p, 'utf8');
  const m = /TERMINAL_CLSID\s*=\s*'(\{[0-9A-Fa-f-]{36}\})'/.exec(src);
  assert.ok(m, 'TERMINAL_CLSID يجب أن يكون GUID صالحًا بين قوسين');
});

test('main.js يدعم وضع الترمنال الافتراضي (resolveRunCommand)', () => {
  const mainSrc = readFileSync(path.join(root, 'main.js'), 'utf8');
  assert.match(mainSrc, /function resolveRunCommand\(/, 'main.js يجب أن يحوي resolveRunCommand');
  assert.match(mainSrc, /spawn\(shell,\s*shellArgs/, 'الـ pty يجب أن يستقبل shellArgs (أمر conhost التفويضي)');
});

test('bin/araterm.js يدعم --set-default-terminal و --unset-default-terminal', () => {
  const binSrc = readFileSync(path.join(root, pkg.bin.araterm), 'utf8');
  assert.match(binSrc, /--set-default-terminal/, 'bin يجب أن يدعم --set-default-terminal');
  assert.match(binSrc, /--unset-default-terminal/, 'bin يجب أن يدعم --unset-default-terminal');
  assert.match(binSrc, /DelegationTerminal/, 'bin يجب أن يكتب DelegationTerminal في registry');
  assert.match(binSrc, /setDefaultTerminalLinux/, 'bin يجب أن يدعم تسجيل الترمنال الافتراضي على لينكس');
  assert.match(binSrc, /xdg-terminal-exec/, 'bin يجب أن يكتب xdg-terminal-exec على لينكس');
});

test('win32/bidi-hook: مصدر الـ DLL التجريبي وسكربتات التثبيت موجودة', () => {
  const dir = path.join(root, 'win32', 'bidi-hook');
  for (const f of ['bidi_hook.cpp', 'install.ps1', 'uninstall.ps1', 'README.md']) {
    assert.ok(existsSync(path.join(dir, f)), `win32/bidi-hook/${f} غير موجود`);
  }
  const cpp = readFileSync(path.join(dir, 'bidi_hook.cpp'), 'utf8');
  assert.match(cpp, /DllMain/, 'bidi_hook.cpp يجب أن يحوي DllMain');
  assert.match(cpp, /ExtTextOutW/, 'bidi_hook.cpp يجب أن يhook ExtTextOutW');
  assert.match(cpp, /conhost\.exe/, 'bidi_hook.cpp يجب أن يستهدف conhost فقط');
  const install = readFileSync(path.join(dir, 'install.ps1'), 'utf8');
  assert.match(install, /AppInit_DLLs/, 'install.ps1 يجب أن يسجل AppInit_DLLs');
});

test('main.js يمسك بملف ESM (type:module أو امتداد .mjs)', () => {
  const isEsm = pkg.type === 'module' || /main.*\.mjs/.test(pkg.main || '');
  const mainSrc = readFileSync(path.join(root, 'main.js'), 'utf8');
  assert.ok(isEsm, 'هذا الاختبار يفترض main كـ ESM');
  assert.match(mainSrc, /^import\s\{[^}]*\}\sfrom\s'electron';/m,
    'main.js يجب أن يبدأ باستيراد Electron عبر import');
});
