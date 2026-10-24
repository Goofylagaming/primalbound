#define UNICODE
#define _UNICODE
#include <windows.h>
#include <wchar.h>

int WINAPI wWinMain(HINSTANCE instance, HINSTANCE previous, PWSTR command_line, int show) {
    (void)instance; (void)previous; (void)command_line; (void)show;
    wchar_t module[MAX_PATH];
    DWORD len = GetModuleFileNameW(NULL, module, MAX_PATH);
    if (len == 0 || len >= MAX_PATH) {
        MessageBoxW(NULL, L"Primalbound could not locate its installation folder.", L"Primalbound Launcher", MB_OK | MB_ICONERROR);
        return 1;
    }
    wchar_t *slash = wcsrchr(module, L'\\');
    if (slash == NULL) return 1;
    *slash = L'\0';

    wchar_t exe[MAX_PATH];
    if (swprintf_s(exe, MAX_PATH, L"%s\\PrimalboundWorld.exe", module) < 0) return 1;
    if (GetFileAttributesW(exe) == INVALID_FILE_ATTRIBUTES) {
        MessageBoxW(NULL, L"PrimalboundWorld.exe is missing. Extract the complete Primalbound ZIP before running the launcher.", L"Primalbound Launcher", MB_OK | MB_ICONERROR);
        return 1;
    }

    wchar_t command[MAX_PATH * 2];
    if (swprintf_s(command, MAX_PATH * 2, L"\"%s\" --launcher", exe) < 0) return 1;

    STARTUPINFOW si;
    PROCESS_INFORMATION pi;
    ZeroMemory(&si, sizeof(si));
    ZeroMemory(&pi, sizeof(pi));
    si.cb = sizeof(si);

    if (!CreateProcessW(exe, command, NULL, NULL, FALSE, 0, NULL, module, &si, &pi)) {
        MessageBoxW(NULL, L"PrimalboundWorld.exe could not be started.", L"Primalbound Launcher", MB_OK | MB_ICONERROR);
        return 1;
    }
    CloseHandle(pi.hThread);
    CloseHandle(pi.hProcess);
    return 0;
}
