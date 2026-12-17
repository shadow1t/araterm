// bidi_hook.cpp — EXPERIMENTAL.
//
// DLL loaded into conhost.exe via AppInit_DLLs. It IAT-hooks gdi32's
// ExtTextOutW / TextOutW and reorders Arabic (RTL) runs with a simplified
// UAX#9 pass before the classic console renderer draws them, so Arabic
// typed in the official Windows console appears in correct visual order.
//
// WARNING: untested across Windows builds. conhost is a system process —
// a broken hook can crash every console window. Use at your own risk.

#include <windows.h>
#include <algorithm>
#include <string>

static bool isArabic(wchar_t c) {
    return (c >= 0x0600 && c <= 0x06FF) || (c >= 0x0750 && c <= 0x077F) ||
           (c >= 0x08A0 && c <= 0x08FF) || (c >= 0xFB50 && c <= 0xFDFF) ||
           (c >= 0xFE70 && c <= 0xFEFF);
}
static bool isStrongRtl(wchar_t c) { return isArabic(c) || (c >= 0x0590 && c <= 0x05FF); }
static bool isStrongLtr(wchar_t c) { return (c >= L'A' && c <= L'Z') || (c >= L'a' && c <= L'z'); }

// Simplified UAX#9 for a single rendered line: paragraph direction from the
// first strong char; split into runs; reverse RTL runs; if the paragraph is
// RTL reverse the whole line so it lays out right-to-left.
static std::wstring reorderLine(const wchar_t* s, UINT len) {
    bool paraRtl = false;
    for (UINT i = 0; i < len; i++) {
        if (isStrongRtl(s[i])) { paraRtl = true; break; }
        if (isStrongLtr(s[i])) break;
    }
    std::wstring out(s, len);
    UINT i = 0;
    while (i < len) {
        bool rtl = isStrongRtl(out[i]);
        UINT j = i;
        while (j < len && isStrongRtl(out[j]) == rtl) j++;
        if (rtl) std::reverse(out.begin() + i, out.begin() + j);
        i = j;
    }
    if (paraRtl && len > 1) std::reverse(out.begin(), out.end());
    return out;
}

static bool containsArabic(LPCWSTR s, UINT len) {
    for (UINT i = 0; i < len; i++) if (isArabic(s[i])) return true;
    return false;
}

// ---------------------------------------------------------------------------
// IAT hook helpers
// ---------------------------------------------------------------------------

typedef BOOL(WINAPI* ExtTextOutW_t)(HDC, int, int, UINT, const RECT*, LPCWSTR, UINT, const INT*);
typedef BOOL(WINAPI* TextOutW_t)(HDC, int, int, LPCWSTR, int);

static ExtTextOutW_t fpExtTextOutW = nullptr;
static TextOutW_t fpTextOutW = nullptr;

static BOOL WINAPI HookedExtTextOutW(HDC hdc, int x, int y, UINT opts, const RECT* prc,
                                      LPCWSTR s, UINT len, const INT* pdx) {
    if (s && len && containsArabic(s, len)) {
        std::wstring w = reorderLine(s, len);
        return fpExtTextOutW(hdc, x, y, opts, prc, w.c_str(), (UINT)w.size(), pdx);
    }
    return fpExtTextOutW(hdc, x, y, opts, prc, s, len, pdx);
}

static BOOL WINAPI HookedTextOutW(HDC hdc, int x, int y, LPCWSTR s, int len) {
    if (s && len > 0 && containsArabic(s, (UINT)len)) {
        std::wstring w = reorderLine(s, (UINT)len);
        return fpTextOutW(hdc, x, y, w.c_str(), (int)w.size());
    }
    return fpTextOutW(hdc, x, y, s, len);
}

// Patch the IAT entry of `func` imported from `dll` inside the main module.
static void hookIat(HMODULE exe, const char* dll, const char* func, void* replacement, void** original) {
    if (!exe) return;
    auto dos = (IMAGE_DOS_HEADER*)exe;
    if (dos->e_magic != IMAGE_DOS_SIGNATURE) return;
    auto nt = (IMAGE_NT_HEADERS*)((BYTE*)exe + dos->e_lfanew);
    IMAGE_DATA_DIRECTORY impDir = nt->OptionalHeader.DataDirectory[IMAGE_DIRECTORY_ENTRY_IMPORT];
    if (!impDir.VirtualAddress) return;
    auto desc = (IMAGE_IMPORT_DESCRIPTOR*)((BYTE*)exe + impDir.VirtualAddress);
    for (; desc->Name; desc++) {
        const char* name = (const char*)((BYTE*)exe + desc->Name);
        if (_stricmp(name, dll) != 0) continue;
        auto thunk = (IMAGE_THUNK_DATA*)((BYTE*)exe + desc->FirstThunk);
        auto origThunk = (IMAGE_THUNK_DATA*)((BYTE*)exe + (desc->OriginalFirstThunk ? desc->OriginalFirstThunk : desc->FirstThunk));
        for (int i = 0; origThunk[i].u1.Function; i++) {
            const char* fname = nullptr;
            if (IMAGE_SNAP_BY_ORDINAL(origThunk[i].u1.Ordinal))
                continue;
            auto imp = (IMAGE_IMPORT_BY_NAME*)((BYTE*)exe + origThunk[i].u1.Function);
            fname = imp->Name;
            if (strcmp(fname, func) != 0) continue;
            DWORD oldProt;
            VirtualProtect(&thunk[i], sizeof(void*), PAGE_READWRITE, &oldProt);
            *original = (void*)thunk[i].u1.Function;
            thunk[i].u1.Function = (DWORD_PTR)replacement;
            VirtualProtect(&thunk[i], sizeof(void*), oldProt, &oldProt);
            return;
        }
    }
}

static bool isConhost() {
    wchar_t path[MAX_PATH];
    GetModuleFileNameW(nullptr, path, MAX_PATH);
    std::wstring p(path);
    for (auto& c : p) c = (wchar_t)towlower(c);
    return p.find(L"conhost.exe") != std::wstring::npos;
}

BOOL APIENTRY DllMain(HMODULE mod, DWORD reason, LPVOID) {
    if (reason == DLL_PROCESS_ATTACH) {
        DisableThreadLibraryCalls(mod);
        if (isConhost()) {
            HMODULE exe = GetModuleHandleW(nullptr);
            hookIat(exe, "gdi32.dll", "ExtTextOutW", (void*)HookedExtTextOutW, (void**)&fpExtTextOutW);
            hookIat(exe, "gdi32.dll", "TextOutW", (void*)HookedTextOutW, (void**)&fpTextOutW);
        }
    }
    return TRUE;
}
