// PB-U01 release-gate fixture; this is NOT a game or distributable binary.
// Used only in a disposable Windows CI folder named PrimalboundWorld.exe.
#define UNICODE
#define _UNICODE
#include <windows.h>
#include <cwchar>

int wmain(int argc, wchar_t** argv) {
    if (argc != 2 || wcscmp(argv[1], L"--play") != 0) return 41;
    wchar_t marker[MAX_PATH]{};
    const DWORD count = GetEnvironmentVariableW(L"PB_U01_SMOKE_MARKER", marker, MAX_PATH);
    if (!count || count >= MAX_PATH) return 42;
    const HANDLE file = CreateFileW(marker, GENERIC_WRITE, 0, nullptr,
                                    CREATE_NEW, FILE_ATTRIBUTE_NORMAL, nullptr);
    if (file == INVALID_HANDLE_VALUE) return 43;
    const char contents[] = "PB-U01 fixture invoked with --play; no save files opened\n";
    DWORD written = 0;
    const BOOL ok = WriteFile(file, contents, sizeof(contents) - 1, &written, nullptr);
    CloseHandle(file);
    Sleep(150);
    return ok && written == sizeof(contents) - 1 ? 0 : 44;
}
