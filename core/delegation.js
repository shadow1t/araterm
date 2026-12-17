'use strict';

/**
 * GUID ثابت لتسجيل araterm كترمنال افتراضي للنظام.
 *
 * على ويندوز 11+، conhost يقرأ HKCU\Console\Delegation (DelegationTerminal)
 * ثم يبحث عن الـ GUID في HKCR\CLSID\{GUID}\LocalServer32 ليطلق التيرمنال
 * بدل نافذة console عادية — أي cmd/PowerShell/agy يفتح داخل araterm.
 */
export const TERMINAL_CLSID = '{A4A7E11A-7E5A-4A11-8A7E-11A7E57A7E11}';
