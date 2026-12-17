#!/usr/bin/env node
'use strict';

/**
 * araterm — مشغّل سطر الأوامر.
 *
 * بعد التثبيت (npm link أو npm i -g أو مثبت الويندوز) يكفي أن يفتح أي cmd أو PowerShell
 * أن يكتب `araterm` في أي مجلد فيفتح araterm هناك مباشرة،
 * مع تمرير أي مجلد كمعامل:  araterm D:\projects
 *
 * أوامر خاصة (ويندوز 11+):
 *   araterm --set-default-terminal    تسجيل araterm كترمنال النظام الافتراضي —
 *                                     أي cmd/PowerShell/agy يفتح داخل araterm تلقائيًا
 *   araterm --unset-default-terminal  إلغاء التسجيل والعودة للـ conhost العادي
 */

import { spawn, execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';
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
  if (process.platform !== 'win32') {
    console.error('araterm: --set-default-terminal يعمل على ويندوز 11+ فقط.');
    process.exit(1);
  }
  const server = `"${electronPath}" "${appDir}"`;
  reg(['add', 'HKCU\\Console\\Delegation', '/v', 'DelegationConsole', '/t', 'REG_SZ', '/d', TERMINAL_CLSID, '/f']);
  reg(['add', 'HKCU\\Console\\Delegation', '/v', 'DelegationTerminal', '/t', 'REG_SZ', '/d', TERMINAL_CLSID, '/f']);
  reg(['add', `HKCR\\CLSID\\${TERMINAL_CLSID}`, '/ve', '/d', 'araterm', '/f']);
  reg(['add', `HKCR\\CLSID\\${TERMINAL_CLSID}\\LocalServer32`, '/ve', '/d', server, '/f']);
  console.log('araterm أصبح الترمنال الافتراضي للنظام — أي cmd/PowerShell/agy يفتح داخله تلقائيًا.');
}

function unsetDefaultTerminal() {
  if (process.platform !== 'win32') {
    console.error('araterm: --unset-default-terminal يعمل على ويندوز فقط.');
    process.exit(1);
  }
  reg(['delete', 'HKCU\\Console\\Delegation', '/v', 'DelegationConsole', '/f']);
  reg(['delete', 'HKCU\\Console\\Delegation', '/v', 'DelegationTerminal', '/f']);
  reg(['delete', `HKCR\\CLSID\\${TERMINAL_CLSID}`, '/f']);
  console.log('تم إلغاء تسجيل araterm كترمنال افتراضي — conhost عاد للوضع الافتراضي.');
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
