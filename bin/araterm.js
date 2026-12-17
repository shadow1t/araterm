#!/usr/bin/env node
'use strict';

/**
 * araterm — مشغّل سطر الأوامر.
 *
 * بعد التثبيت (npm link أو npm i -g أو مثبت الويندوز) يكفي أن يفتح أي cmd أو PowerShell
 * أن يكتب `araterm` في أي مجلد فيفتح araterm هناك مباشرة،
 * مع تمرير أي مجلد كمعامل:  araterm D:\projects
 */

import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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

const args = process.argv.slice(2);
const child = spawn(electronPath, [appDir, ...args], {
  cwd: process.cwd(),
  stdio: 'inherit',
  detached: true,
  windowsHide: false,
});
child.unref();
