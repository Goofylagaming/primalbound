#define UNICODE
#define _UNICODE
#define NOMINMAX
#include <windows.h>
#include <shellapi.h>
#include <algorithm>
#include <string>
#include <thread>
#include <cwchar>

namespace {
constexpr wchar_t kWindowClass[] = L"PrimalboundWorldLauncher";
constexpr wchar_t kNotesUrl[] =
    L"https://github.com/Goofylagaming/primalbound-downloads/releases/latest";
constexpr UINT kWorldReturned = WM_APP + 1;
enum ControlId : int {
    ID_PLAY_WORLD = 101, ID_UPDATES, ID_CURRENT, ID_NOTES, ID_QUIT
};

struct App {
    HWND window = nullptr;
    HWND current = nullptr, playWorld = nullptr, updates = nullptr, notes = nullptr, quit = nullptr;
    HFONT titleFont = nullptr, buttonFont = nullptr;
    bool worldRunning = false;
} app;

std::wstring WorldPath() {
    wchar_t module[MAX_PATH]{};
    const DWORD length = GetModuleFileNameW(nullptr, module, MAX_PATH);
    if (!length || length >= MAX_PATH) return L"";
    wchar_t* slash = wcsrchr(module, L'\\');
    if (!slash) return L"";
    *(slash + 1) = L'\0';
    return std::wstring(module) + L"PrimalboundWorld.exe";
}

bool FileExists(const std::wstring& path) {
    if (path.empty()) return false;
    const DWORD attrs = GetFileAttributesW(path.c_str());
    return attrs != INVALID_FILE_ATTRIBUTES && !(attrs & FILE_ATTRIBUTE_DIRECTORY);
}

bool StartWorldProcess(const wchar_t* arguments, PROCESS_INFORMATION& process) {
    const std::wstring exe = WorldPath();
    if (!FileExists(exe)) {
        MessageBoxW(app.window,
            L"PrimalboundWorld.exe was not found. Extract the complete verified Windows ZIP before starting the game.",
            L"Primalbound — Missing World", MB_OK | MB_ICONERROR);
        return false;
    }
    std::wstring command = L"\"" + exe + L"\" " + arguments;
    STARTUPINFOW startup{};
    startup.cb = sizeof(startup);
    ZeroMemory(&process, sizeof(process));
    std::wstring workingDir = exe.substr(0, exe.find_last_of(L"\\/"));
    if (!CreateProcessW(exe.c_str(), command.data(), nullptr, nullptr, FALSE, 0,
            nullptr, workingDir.c_str(), &startup, &process)) {
        MessageBoxW(app.window, L"Windows could not start Primalbound World.",
                    L"Primalbound", MB_OK | MB_ICONERROR);
        return false;
    }
    CloseHandle(process.hThread);
    process.hThread = nullptr;
    return true;
}

void OpenExternal(const wchar_t* url) {
    if (reinterpret_cast<INT_PTR>(ShellExecuteW(app.window, L"open", url,
            nullptr, nullptr, SW_SHOWNORMAL)) <= 32) {
        MessageBoxW(app.window, L"Could not open the requested page.",
                    L"Primalbound", MB_OK | MB_ICONWARNING);
    }
}

HWND AddButton(HWND parent, int id, const wchar_t* label) {
    HWND button = CreateWindowExW(0, L"BUTTON", label,
        WS_CHILD | WS_VISIBLE | WS_TABSTOP | BS_OWNERDRAW,
        0, 0, 100, 44, parent, reinterpret_cast<HMENU>(static_cast<INT_PTR>(id)),
        GetModuleHandleW(nullptr), nullptr);
    SendMessageW(button, WM_SETFONT, reinterpret_cast<WPARAM>(app.buttonFont), TRUE);
    return button;
}

void Layout() {
    if (!app.window || !app.playWorld) return;
    RECT area{};
    GetClientRect(app.window, &area);
    const int w = area.right - area.left;
    const int h = area.bottom - area.top;
    const int buttonWidth = std::min(440, std::max(280, w - 72));
    const int x = (w - buttonWidth) / 2;
    const int startY = std::min(258, std::max(208, h - 410));
    HWND primary[] = {app.playWorld, app.updates, app.current, app.notes, app.quit};
    for (int i = 0; i < 5; ++i) {
        MoveWindow(primary[i], x, startY + i * 59, buttonWidth, 49, TRUE);
    }
    InvalidateRect(app.window, nullptr, TRUE);
}

void StartWorld() {
    if (app.worldRunning) return;
    PROCESS_INFORMATION process{};
    if (!StartWorldProcess(L"-- --play", process)) return;
    app.worldRunning = true;
    ShowWindow(app.window, SW_HIDE);
    const HWND window = app.window;
    const HANDLE handle = process.hProcess;
    std::thread([window, handle] {
        const DWORD waitResult = WaitForSingleObject(handle, INFINITE);
        DWORD exitCode = 1;
        if (waitResult == WAIT_OBJECT_0) GetExitCodeProcess(handle, &exitCode);
        CloseHandle(handle);
        PostMessageW(window, kWorldReturned, static_cast<WPARAM>(exitCode), 0);
    }).detach();
}

void CheckUpdates() {
    PROCESS_INFORMATION process{};
    if (!StartWorldProcess(L"-- --launcher", process)) return;
    CloseHandle(process.hProcess);
    // Important: the existing verified post-exit updater replaces
    // PrimalboundLauncher.exe. Exit this process before it performs that copy.
    DestroyWindow(app.window);
}

void DrawButton(LPDRAWITEMSTRUCT item) {
    HDC dc = item->hDC;
    RECT rect = item->rcItem;
    const bool selected = (item->itemState & ODS_SELECTED) != 0;
    COLORREF bg = item->CtlID == ID_PLAY_WORLD ? RGB(194, 157, 69) : RGB(35, 52, 57);
    if (selected) bg = item->CtlID == ID_PLAY_WORLD ? RGB(158, 129, 59) : RGB(54, 76, 81);
    const HBRUSH brush = CreateSolidBrush(bg);
    FillRect(dc, &rect, brush);
    DeleteObject(brush);
    SetBkMode(dc, TRANSPARENT);
    SetTextColor(dc, item->CtlID == ID_PLAY_WORLD ? RGB(13, 23, 28) : RGB(234, 241, 237));
    const HFONT oldFont = static_cast<HFONT>(SelectObject(dc, app.buttonFont));
    wchar_t text[128]{};
    GetWindowTextW(item->hwndItem, text, 128);
    DrawTextW(dc, text, -1, &rect, DT_SINGLELINE | DT_CENTER | DT_VCENTER);
    SelectObject(dc, oldFont);
    if (item->itemState & ODS_FOCUS) DrawFocusRect(dc, &rect);
}

void DrawTitle(HWND hwnd) {
    PAINTSTRUCT paint{};
    HDC dc = BeginPaint(hwnd, &paint);
    RECT area{};
    GetClientRect(hwnd, &area);
    HBRUSH background = CreateSolidBrush(RGB(14, 22, 28));
    FillRect(dc, &area, background);
    DeleteObject(background);
    SetBkMode(dc, TRANSPARENT);
    RECT title{0, 88, area.right, 170};
    SelectObject(dc, app.titleFont);
    SetTextColor(dc, RGB(208, 170, 79));
    DrawTextW(dc, L"Primalbound World", -1, &title, DT_CENTER | DT_SINGLELINE);
    EndPaint(hwnd, &paint);
}

LRESULT CALLBACK WindowProc(HWND hwnd, UINT message, WPARAM wp, LPARAM lp) {
    switch (message) {
    case WM_CREATE:
        app.window = hwnd;
        app.titleFont = CreateFontW(-54, 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE,
                DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS,
                CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
        app.buttonFont = CreateFontW(-18, 0, 0, 0, FW_SEMIBOLD, FALSE, FALSE, FALSE,
                DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS,
                CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
        app.playWorld = AddButton(hwnd, ID_PLAY_WORLD, L"Play World");
        app.updates = AddButton(hwnd, ID_UPDATES, L"Check for Updates");
        app.current = AddButton(hwnd, ID_CURRENT, L"Play Current Version");
        app.notes = AddButton(hwnd, ID_NOTES, L"Patch Notes");
        app.quit = AddButton(hwnd, ID_QUIT, L"Exit");
        SetFocus(app.playWorld);
        Layout();
        return 0;
    case WM_SIZE:
        Layout();
        return 0;
    case WM_DRAWITEM:
        DrawButton(reinterpret_cast<LPDRAWITEMSTRUCT>(lp));
        return TRUE;
    case WM_COMMAND:
        switch (LOWORD(wp)) {
        case ID_CURRENT:
        case ID_PLAY_WORLD: StartWorld(); break;
        case ID_UPDATES: CheckUpdates(); break;
        case ID_NOTES: OpenExternal(kNotesUrl); break;
        case ID_QUIT: DestroyWindow(hwnd); break;
        }
        return 0;
    case kWorldReturned:
        app.worldRunning = false;
        ShowWindow(hwnd, SW_SHOW);
        ShowWindow(hwnd, SW_RESTORE);
        SetForegroundWindow(hwnd);
        Layout();
        if (wp != 0) MessageBoxW(hwnd,
            L"World exited unexpectedly. Its existing save files have not been modified by the launcher.",
            L"Primalbound World", MB_OK | MB_ICONWARNING);
        return 0;
    case WM_GETMINMAXINFO: {
        auto* minmax = reinterpret_cast<MINMAXINFO*>(lp);
        minmax->ptMinTrackSize = POINT{880, 610};
        return 0;
    }
    case WM_PAINT: DrawTitle(hwnd); return 0;
    case WM_DESTROY:
        if (app.titleFont) DeleteObject(app.titleFont);
        if (app.buttonFont) DeleteObject(app.buttonFont);
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProcW(hwnd, message, wp, lp);
}
}  // namespace

int WINAPI wWinMain(HINSTANCE instance, HINSTANCE, PWSTR, int show) {
    WNDCLASSEXW cls{};
    cls.cbSize = sizeof(cls);
    cls.hInstance = instance;
    cls.lpszClassName = kWindowClass;
    cls.lpfnWndProc = WindowProc;
    cls.hCursor = LoadCursorW(nullptr, IDC_ARROW);
    cls.hIcon = LoadIconW(nullptr, IDI_APPLICATION);
    if (!RegisterClassExW(&cls)) {
        return 1;
    }
    HWND window = CreateWindowExW(0, kWindowClass, L"Primalbound World",
                WS_OVERLAPPEDWINDOW, CW_USEDEFAULT, CW_USEDEFAULT, 1280, 760,
                nullptr, nullptr, instance, nullptr);
    if (!window) {
        return 1;
    }
    ShowWindow(window, show == SW_HIDE ? SW_SHOWNORMAL : show);
    UpdateWindow(window);
    MSG msg{};
    while (GetMessageW(&msg, nullptr, 0, 0) > 0) {
        if (IsDialogMessageW(window, &msg)) continue;
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }
    return static_cast<int>(msg.wParam);
}
