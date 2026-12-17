#!/usr/bin/env node
'use strict';

/**
 * araterm — مشغّل سطر الأوامر.
 *
 * بعد التثبيت (npm link أو npm i -g أو مثبت الويندوز) يكفي أن يفتح أي cmd أو PowerShell
 * أن يكتب `araterm` في أي مجلد فيفتح araterm هناك مباشرة،
 * مع تمرير أي مجلد كمعامل:  araterm D:\projects
 *
 * أوامر خاصة (ويندوز 11+ / لينكس):
 *   araterm --set-default-terminal    تسجيل araterm كترمنال النظام الافتراضي —
 *                                     أي cmd/PowerShell/agy يفتح داخل araterm تلقائيًا
 *   araterm --unset-default-terminal  إلغاء التسجيل والعودة للـ conhost العادي
 */

import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { TERMINAL_CLSID } from '../core/delegation.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const appDir = path.resolve(__dirname, '..');

const require = createRequire(import.meta.url);
let electronPath;
try {
  electronPath = require('electron');
} catch {
  console.error(
    'araterm: electron غير موجود — شغّل "npm install" داخل مجلد araterm أولًا، ' +
    'أو ثبّت نسخة الويندوز من صفحة Releases.'
  );
  process.exit(1);
}

function reg(args) {
  execFileSync('reg', args, { stdio: 'inherit' });
}

function setDefaultTerminal() {
  if (process.platform === 'win32') return setDefaultTerminalWindows();
  if (process.platform === 'linux') return setDefaultTerminalLinux();
  console.error('araterm: --set-default-terminal مدعوم على ويندوز 11+ ولينكس.');
  process.exit(1);
}

function setDefaultTerminalWindows() {
  const server = `"${electronPath}" "${appDir}"`;
  reg(['add', 'HKCU\\Console\\Delegation', '/v', 'DelegationConsole', '/t', 'REG_SZ', '/d', TERMINAL_CLSID, '/f']);
  reg(['add', 'HKCU\\Console\\Delegation', '/v', 'DelegationTerminal', '/t', 'REG_SZ', '/d', TERMINAL_CLSID, '/f']);
  reg(['add', `HKCR\\CLSID\\${TERMINAL_CLSID}`, '/ve', '/d', 'araterm', '/f']);
  reg(['add', `HKCR\\CLSID\\${TERMINAL_CLSID}\\LocalServer32`, '/ve', '/d', server, '/f']);
  console.log('araterm أصبح الترمنال الافتراضي للنظام — أي cmd/PowerShell/agy يفتح داخله تلقائيًا.');
}

function setDefaultTerminalLinux() {
  const binPath = fileURLToPath(import.meta.url);
  const launcher = `${process.execPath} ${binPath}`;
  let done = false;
  try {
    execFileSync('gsettings', [
      'set', 'org.gnome.desktop.default-applications.terminal', 'exec', launcher,
    ], { stdio: 'pipe' });
    execFileSync('gsettings', [
      'set', 'org.gnome.desktop.default-applications.terminal', 'exec-arg', '',
    ], { stdio: 'pipe' });
    console.log('GNOME: araterm أصبح التيرمنال الافتراضي.');
    done = true;
  } catch { /* ليس GNOME — ننتقل لـ xdg-terminal-exec */ }
  try {
    const xdgDir = path.join(os.homedir(), '.config');
    fs.mkdirSync(xdgDir, { recursive: true });
    fs.writeFileSync(path.join(xdgDir, 'xdg-terminal-exec'), 'araterm\n');
    console.log('xdg-terminal-exec: تم تسجيل araterm.');
    done = true;
  } catch (e) {
    console.error(`araterm: تعذّر تسجيل الترمنال الافتراضي: ${e.message}`);
  }
  if (done) console.log('araterm أصبح الترمنال الافتراضي — أي نافذة تيرمنال تفتح الآن داخل araterm.');
  else process.exit(1);
}

function unsetDefaultTerminal() {
  if (process.platform === 'linux') return unsetDefaultTerminalLinux();
  if (process.platform !== 'win32') {
    console.error('araterm: --unset-default-terminal مدعوم على ويندوز ولينكس.');
    process.exit(1);
  }
  reg(['delete', 'HKCU\\Console\\Delegation', '/v', 'DelegationConsole', '/f']);
  reg(['delete', 'HKCU\\Console\\Delegation', '/v', 'DelegationTerminal', '/f']);
  reg(['delete', `HKCR\\CLSID\\${TERMINAL_CLSID}`, '/f']);
  console.log('تم إلغاء تسجيل araterm كترمنال افتراضي — conhost عاد للوضع الافتراضي.');
}

function unsetDefaultTerminalLinux() {
  try {
    execFileSync('gsettings', [
      'reset', 'org.gnome.desktop.default-applications.terminal', 'exec',
    ], { stdio: 'pipe' });
    execFileSync('gsettings', [
      'reset', 'org.gnome.desktop.default-applications.terminal', 'exec-arg',
    ], { stdio: 'pipe' });
  } catch { /* ليس GNOME */ }
  try {
    fs.unlinkSync(path.join(os.homedir(), '.config', 'xdg-terminal-exec'));
  } catch { /* الملف غير موجود */ }
  console.log('تم إلغاء تسجيل araterm كترمنال افتراضي على لينكس.');
}

const args = process.argv.slice(2);
if (args[0] === '--set-default-terminal') setDefaultTerminal();
else if (args[0] === '--unset-default-terminal') unsetDefaultTerminal();
else {
  const child = spawn(electronPath, [appDir, ...args], {
    cwd: process.cwd(),
    stdio: 'inherit',
    detached: true,
    windowsHide: false,
  });
  child.unref();
}
