// PB-U01: Windows-first Primalbound main menu.
// Keep the historical C bootstrap until the verified publisher switches to this file.
// This binary remains a single PrimalboundLauncher.exe so existing update ZIPs
// can retain their strict flat-file allowlist and rollback behaviour.
#define UNICODE
#define _UNICODE
#define NOMINMAX
#include <windows.h>
#include <shellapi.h>
#include <shlobj.h>
#include <WebView2.h>
#include <wrl.h>
#include <algorithm>
#include <string>
#include <thread>
#include <cwchar>
#include <cwctype>

using Microsoft::WRL::Callback;
using Microsoft::WRL::ComPtr;

namespace {
constexpr wchar_t kWindowClass[] = L"PrimalboundUnifiedLauncher";
// The branded /web/ path is currently a gateway page, not the React game.
// Use the verified W42 cloud-hosted gameplay origin until the branded
// route serves the same game and same-origin account API.
constexpr wchar_t kWebGameUrl[] = L"https://primalbound-cloud-preview.onrender.com/";
constexpr wchar_t kNotesUrl[] =
    L"https://github.com/Goofylagaming/primalbound-downloads/releases/latest";
// Official Microsoft page; installation is user-initiated and never automatic.
constexpr wchar_t kWebView2RuntimeUrl[] =
    L"https://developer.microsoft.com/en-us/microsoft-edge/webview2/";
constexpr UINT kWorldReturned = WM_APP + 1;
enum ControlId : int {
    ID_PLAY_WEB = 101, ID_PLAY_WORLD, ID_UPDATES, ID_NOTES, ID_QUIT,
    ID_BACK, ID_REFRESH, ID_BROWSER, ID_WEBVIEW_RUNTIME
};
enum class Mode { Menu, Web, World };

struct App {
    HWND window = nullptr;
    HWND playWeb = nullptr, playWorld = nullptr, updates = nullptr;
    HWND notes = nullptr, quit = nullptr, back = nullptr, refresh = nullptr;
    HWND browser = nullptr, runtimeSetup = nullptr;
    HFONT titleFont = nullptr, textFont = nullptr, buttonFont = nullptr;
    Mode mode = Mode::Menu;
    bool loadingWeb = false;
    bool webError = false;
    bool webRuntimeMissing = false;
    bool webHasNavigated = false;
    bool worldRunning = false;
    std::wstring webMessage;
    bool updatedOnLaunch = false;
    ComPtr<ICoreWebView2Controller> controller;
    ComPtr<ICoreWebView2> webview;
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

std::wstring SafeHttpsHost(const std::wstring& uri) {
    std::wstring url = uri;
    std::transform(url.begin(), url.end(), url.begin(),
        [](wchar_t ch) { return static_cast<wchar_t>(towlower(ch)); });
    if (url.size() <= 8 || url.compare(0, 8, L"https://") != 0) return L"";
    const size_t end = url.find_first_of(L"/?#", 8);
    const std::wstring host = url.substr(8, end == std::wstring::npos ?
        std::wstring::npos : end - 8);
    if (host.empty() || host.find_first_of(L"@: \\") != std::wstring::npos)
        return L"";
    return host;
}

bool IsTrustedWebUrl(const std::wstring& url) {
    if (url == L"about:blank") return true;
    const std::wstring host = SafeHttpsHost(url);
    return host == L"primalbound-cloud-preview.onrender.com" ||
           host == L"primalboundgame.com" ||
           host == L"www.primalboundgame.com" ||
           host == L"steamcommunity.com" ||
           host == L"login.steampowered.com";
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
    if (!app.window || !app.playWeb) return;
    RECT area{};
    GetClientRect(app.window, &area);
    const int w = area.right - area.left;
    const int h = area.bottom - area.top;
    const int buttonWidth = std::min(440, std::max(280, w - 72));
    const int x = (w - buttonWidth) / 2;
    const int startY = std::min(258, std::max(208, h - 410));
    const bool menu = app.mode == Mode::Menu;
    HWND primary[] = {app.playWeb, app.playWorld, app.updates, app.notes, app.quit};
    for (int i = 0; i < 5; ++i) {
        MoveWindow(primary[i], x, startY + i * 59, buttonWidth, 49, TRUE);
        ShowWindow(primary[i], menu ? SW_SHOW : SW_HIDE);
    }
    HWND toolbar[] = {app.back, app.refresh, app.browser};
    for (HWND b : toolbar) ShowWindow(b, app.mode == Mode::Web ? SW_SHOW : SW_HIDE);
    MoveWindow(app.runtimeSetup, (w - 260) / 2, h - 120, 260, 44, TRUE);
    ShowWindow(app.runtimeSetup,
               app.mode == Mode::Web && app.webError && app.webRuntimeMissing
                   ? SW_SHOW : SW_HIDE);
    MoveWindow(app.back, 16, 12, 166, 38, TRUE);
    MoveWindow(app.refresh, w - 348, 12, 160, 38, TRUE);
    MoveWindow(app.browser, w - 178, 12, 162, 38, TRUE);
    if (app.controller) {
        RECT browserArea{0, 62, w, h};
        app.controller->put_Bounds(browserArea);
        // Never uncover a failed browser surface when the window is resized.
        app.controller->put_IsVisible(
            app.mode == Mode::Web && !app.webError ? TRUE : FALSE);
    }
    InvalidateRect(app.window, nullptr, TRUE);
}

void ReturnToMenu() {
    app.mode = Mode::Menu;
    Layout();
}

std::wstring ProfileFolder() {
    PWSTR location = nullptr;
    if (FAILED(SHGetKnownFolderPath(FOLDERID_LocalAppData, 0, nullptr, &location))
        || !location) return L"";
    std::wstring root = std::wstring(location) + L"\\HollowValleyStudios";
    CoTaskMemFree(location);
    CreateDirectoryW(root.c_str(), nullptr);
    root += L"\\PrimalboundWebView2";
    if (!CreateDirectoryW(root.c_str(), nullptr)
        && GetLastError() != ERROR_ALREADY_EXISTS) return L"";
    return root;
}

void SetWebFailure(const wchar_t* reason, bool missingRuntime = false) {
    app.loadingWeb = false;
    app.webError = true;
    app.webRuntimeMissing = missingRuntime;
    app.webMessage = reason;
    if (app.controller) app.controller->put_IsVisible(FALSE);
    // Refresh the recovery controls and keep the failed view hidden.
    Layout();
}

void ShowWeb() {
    app.mode = Mode::Web;
    Layout();
    if (app.webview && app.controller) {
        // Keep the Web session and unsaved in-browser actions intact on return.
        app.controller->put_IsVisible(TRUE);
        if (!app.webHasNavigated) {
            app.webHasNavigated = true;
            app.loadingWeb = true;
            if (FAILED(app.webview->Navigate(kWebGameUrl)))
                SetWebFailure(L"Web could not start. Use the browser fallback.");
        } else if (app.webError) {
            app.loadingWeb = true;
            if (FAILED(app.webview->Reload()))
                SetWebFailure(L"Web could not reload. Use the browser fallback.");
        }
        return;
    }
    if (app.loadingWeb) return;
    app.loadingWeb = true;
    app.webError = false;
    app.webRuntimeMissing = false;
    app.webMessage = L"Loading Primalbound Web...";
    const std::wstring profile = ProfileFolder();
    if (profile.empty()) {
        SetWebFailure(L"Cannot create a private browser profile for Primalbound.");
        return;
    }
    LPWSTR installedVersion = nullptr;
    const HRESULT runtime = GetAvailableCoreWebView2BrowserVersionString(nullptr,
                                                                          &installedVersion);
    if (installedVersion) CoTaskMemFree(installedVersion);
    if (FAILED(runtime)) {
        SetWebFailure(L"Microsoft Edge WebView2 Runtime is missing. Use Get WebView2 Runtime or Open in Browser.", true);
        return;
    }
    HWND window = app.window;
    const HRESULT create = CreateCoreWebView2EnvironmentWithOptions(
        nullptr, profile.c_str(), nullptr,
        Callback<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>(
            [window](HRESULT hr, ICoreWebView2Environment* environment) -> HRESULT {
                if (!IsWindow(window)) return S_OK;
                if (FAILED(hr) || !environment) {
                    SetWebFailure(L"Primalbound could not start the embedded browser.");
                    return S_OK;
                }
                const HRESULT controllerStatus = environment->CreateCoreWebView2Controller(
                    window,
                    Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>(
                        [window](HRESULT controllerResult, ICoreWebView2Controller* controller) -> HRESULT {
                            if (!IsWindow(window)) return S_OK;
                            app.loadingWeb = false;
                            if (FAILED(controllerResult) || !controller) {
                                SetWebFailure(L"The embedded browser could not open.");
                                return S_OK;
                            }
                            app.controller = controller;
                            if (FAILED(app.controller->get_CoreWebView2(
                                    app.webview.ReleaseAndGetAddressOf())) || !app.webview) {
                                app.controller->Close();
                                app.controller.Reset();
                                SetWebFailure(L"The embedded browser was not initialized.");
                                return S_OK;
                            }
                            // Do not add a native JavaScript bridge or share the World
                            // session cookie: Web and World saves remain independent.
                            ComPtr<ICoreWebView2Settings> settings;
                            if (SUCCEEDED(app.webview->get_Settings(settings.GetAddressOf()))
                                    && settings) {
                                settings->put_AreDevToolsEnabled(FALSE);
                            }
                            // No privileged native-to-JavaScript bridge is provided.
                            // Only the game and Steam OpenID are embedded; outbound
                            // user-initiated HTTPS links use the regular browser.
                            EventRegistrationToken navigationToken{};
                            app.webview->add_NavigationStarting(
                                Callback<ICoreWebView2NavigationStartingEventHandler>(
                                    [](ICoreWebView2*, ICoreWebView2NavigationStartingEventArgs* args) -> HRESULT {
                                        LPWSTR raw = nullptr;
                                        if (FAILED(args->get_Uri(&raw))) return S_OK;
                                        const std::wstring destination = raw ? raw : L"";
                                        if (raw) CoTaskMemFree(raw);
                                        if (!IsTrustedWebUrl(destination)) {
                                            args->put_Cancel(TRUE);
                                            BOOL userInitiated = FALSE;
                                            args->get_IsUserInitiated(&userInitiated);
                                            if (userInitiated && !SafeHttpsHost(destination).empty())
                                                OpenExternal(destination.c_str());
                                        }
                                        return S_OK;
                                    }).Get(), &navigationToken);

                            EventRegistrationToken popupToken{};
                            app.webview->add_NewWindowRequested(
                                Callback<ICoreWebView2NewWindowRequestedEventHandler>(
                                    [](ICoreWebView2*, ICoreWebView2NewWindowRequestedEventArgs* args) -> HRESULT {
                                        LPWSTR raw = nullptr;
                                        if (FAILED(args->get_Uri(&raw))) return S_OK;
                                        const std::wstring destination = raw ? raw : L"";
                                        if (raw) CoTaskMemFree(raw);
                                        if (IsTrustedWebUrl(destination)) return S_OK;
                                        args->put_Handled(TRUE);
                                        BOOL userInitiated = FALSE;
                                        args->get_IsUserInitiated(&userInitiated);
                                        if (userInitiated && !SafeHttpsHost(destination).empty())
                                            OpenExternal(destination.c_str());
                                        return S_OK;
                                    }).Get(), &popupToken);

                            EventRegistrationToken completedToken{};
                            app.webview->add_NavigationCompleted(
                                Callback<ICoreWebView2NavigationCompletedEventHandler>(
                                    [](ICoreWebView2*, ICoreWebView2NavigationCompletedEventArgs* args) -> HRESULT {
                                        BOOL success = FALSE;
                                        args->get_IsSuccess(&success);
                                        if (!success) {
                                            COREWEBVIEW2_WEB_ERROR_STATUS status =
                                                COREWEBVIEW2_WEB_ERROR_STATUS_UNKNOWN;
                                            args->get_WebErrorStatus(&status);
                                            if (status != COREWEBVIEW2_WEB_ERROR_STATUS_OPERATION_CANCELED)
                                                SetWebFailure(L"Primalbound Web could not load. Check your connection, reload, or open the game in your browser.");
                                        } else {
                                            app.loadingWeb = false;
                                            app.webError = false;
                                            app.webMessage.clear();
                                            if (app.controller && app.mode == Mode::Web)
                                                app.controller->put_IsVisible(TRUE);
                                            InvalidateRect(app.window, nullptr, TRUE);
                                        }
                                        return S_OK;
                                    }).Get(), &completedToken);
                            app.webError = false;
                            app.webMessage.clear();
                            Layout();
                            if (app.mode == Mode::Web) {
                                app.webHasNavigated = true;
                                app.loadingWeb = true;
                                if (FAILED(app.webview->Navigate(kWebGameUrl)))
                                    SetWebFailure(L"Could not start Primalbound Web.");
                            }
                            return S_OK;
                        }).Get());
                if (FAILED(controllerStatus)) {
                    SetWebFailure(L"The embedded browser controller could not start.");
                }
                return S_OK;
            }).Get());
    if (FAILED(create)) SetWebFailure(L"Primalbound could not initialize WebView2.");
}

void StartWorld() {
    if (app.worldRunning) return;
    PROCESS_INFORMATION process{};
    if (!StartWorldProcess(L"--play", process)) return;
    app.worldRunning = true;
    app.mode = Mode::World;
    if (app.controller) app.controller->put_IsVisible(FALSE);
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
    if (!StartWorldProcess(L"--launcher", process)) return;
    CloseHandle(process.hProcess);
    // Important: the existing verified post-exit updater replaces
    // PrimalboundLauncher.exe. Exit this process before it performs that copy.
    DestroyWindow(app.window);
}

void DrawButton(LPDRAWITEMSTRUCT item) {
    HDC dc = item->hDC;
    RECT rect = item->rcItem;
    const bool selected = (item->itemState & ODS_SELECTED) != 0;
    COLORREF bg = item->CtlID == ID_PLAY_WEB ? RGB(194, 157, 69) : RGB(35, 52, 57);
    if (selected) bg = item->CtlID == ID_PLAY_WEB ? RGB(158, 129, 59) : RGB(54, 76, 81);
    const HBRUSH brush = CreateSolidBrush(bg);
    FillRect(dc, &rect, brush);
    DeleteObject(brush);
    SetBkMode(dc, TRANSPARENT);
    SetTextColor(dc, item->CtlID == ID_PLAY_WEB ? RGB(13, 23, 28) : RGB(234, 241, 237));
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
    if (app.mode == Mode::Menu) {
        RECT title{0, 88, area.right, 170};
        SelectObject(dc, app.titleFont);
        SetTextColor(dc, RGB(208, 170, 79));
        DrawTextW(dc, L"PRIMALBOUND", -1, &title, DT_CENTER | DT_SINGLELINE);
        RECT subtitle{0, 175, area.right, 216};
        SelectObject(dc, app.textFont);
        SetTextColor(dc, RGB(181, 198, 195));
        DrawTextW(dc, L"One launcher  |  Two ways to play", -1,
                  &subtitle, DT_CENTER | DT_SINGLELINE);
        if (app.updatedOnLaunch) {
            RECT updateNotice{20, area.bottom - 119, area.right - 20, area.bottom - 89};
            SetTextColor(dc, RGB(195, 229, 154));
            DrawTextW(dc, L"Update installed. Choose a game mode to continue.",
                      -1, &updateNotice, DT_CENTER | DT_SINGLELINE);
        }
        RECT footer{0, area.bottom - 76, area.right, area.bottom - 24};
        DrawTextW(dc, L"World plays locally  |  Web requires an internet connection\nExisting saves and the optional updater remain separate.",
                  -1, &footer, DT_CENTER | DT_WORDBREAK);
    } else if (app.mode == Mode::Web) {
        SelectObject(dc, app.textFont);
        SetTextColor(dc, RGB(208, 170, 79));
        RECT header{190, 15, area.right - 360, 50};
        DrawTextW(dc, L"PRIMALBOUND  /  WEB", -1, &header,
                  DT_CENTER | DT_SINGLELINE | DT_VCENTER);
        if (app.loadingWeb || app.webError) {
            RECT message{50, 180, area.right - 50, area.bottom - 120};
            SetTextColor(dc, RGB(218, 230, 225));
            DrawTextW(dc, app.webMessage.c_str(), -1, &message,
                      DT_CENTER | DT_WORDBREAK | DT_VCENTER);
        }
    }
    EndPaint(hwnd, &paint);
}

LRESULT CALLBACK WindowProc(HWND hwnd, UINT message, WPARAM wp, LPARAM lp) {
    switch (message) {
    case WM_CREATE:
        app.window = hwnd;
        app.titleFont = CreateFontW(-54, 0, 0, 0, FW_BOLD, FALSE, FALSE, FALSE,
                DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS,
                CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
        app.textFont = CreateFontW(-19, 0, 0, 0, FW_NORMAL, FALSE, FALSE, FALSE,
                DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS,
                CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
        app.buttonFont = CreateFontW(-18, 0, 0, 0, FW_SEMIBOLD, FALSE, FALSE, FALSE,
                DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS,
                CLEARTYPE_QUALITY, DEFAULT_PITCH, L"Segoe UI");
        app.playWeb = AddButton(hwnd, ID_PLAY_WEB, L"PLAY IDLE RPG  /  WEB");
        app.playWorld = AddButton(hwnd, ID_PLAY_WORLD, L"ENTER WORLD  /  ADVENTURE");
        app.updates = AddButton(hwnd, ID_UPDATES, L"CHECK WORLD UPDATES");
        app.notes = AddButton(hwnd, ID_NOTES, L"PATCH NOTES");
        app.quit = AddButton(hwnd, ID_QUIT, L"EXIT PRIMALBOUND");
        app.back = AddButton(hwnd, ID_BACK, L"BACK TO MENU");
        app.refresh = AddButton(hwnd, ID_REFRESH, L"RELOAD WEB");
        app.browser = AddButton(hwnd, ID_BROWSER, L"OPEN IN BROWSER");
        app.runtimeSetup = AddButton(hwnd, ID_WEBVIEW_RUNTIME, L"GET WEBVIEW2 RUNTIME");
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
        case ID_PLAY_WEB: ShowWeb(); break;
        case ID_PLAY_WORLD: StartWorld(); break;
        case ID_UPDATES: CheckUpdates(); break;
        case ID_NOTES: OpenExternal(kNotesUrl); break;
        case ID_QUIT: DestroyWindow(hwnd); break;
        case ID_BACK: ReturnToMenu(); break;
        case ID_REFRESH:
            if (app.webview) {
                app.loadingWeb = true;
                app.webError = false;
                if (app.controller) app.controller->put_IsVisible(TRUE);
                if (FAILED(app.webview->Reload()))
                    SetWebFailure(L"Web could not reload. Use Open in Browser.");
            } else ShowWeb();
            break;
        case ID_BROWSER: OpenExternal(kWebGameUrl); break;
        case ID_WEBVIEW_RUNTIME: OpenExternal(kWebView2RuntimeUrl); break;
        }
        return 0;
    case kWorldReturned:
        app.worldRunning = false;
        app.mode = Mode::Menu;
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
        if (app.controller) app.controller->Close();
        app.webview.Reset();
        app.controller.Reset();
        if (app.titleFont) DeleteObject(app.titleFont);
        if (app.textFont) DeleteObject(app.textFont);
        if (app.buttonFont) DeleteObject(app.buttonFont);
        PostQuitMessage(0);
        return 0;
    }
    return DefWindowProcW(hwnd, message, wp, lp);
}
}  // namespace


bool RunIsolatedWindowSmoke(HWND window) {
    // Never run this against a real World installation: the private CI
    // fixture must be present beside the launcher and uses disposable files.
    const std::wstring world = WorldPath();
    if (world.empty()) return false;
    const size_t slash = world.find_last_of(L"\\/");
    if (slash == std::wstring::npos) return false;
    const std::wstring sentinel =
        world.substr(0, slash + 1) + L"PB_U01_FIXTURE_ONLY.txt";
    if (!FileExists(sentinel) || !FileExists(world)) return false;
    if (!app.playWeb || !app.playWorld || !app.updates ||
        !app.notes || !app.quit || !app.back || !app.refresh ||
        !app.browser || !app.runtimeSetup)
        return false;

    // Exercise the actual layout and show/hide logic without touching the
    // real Web session or requesting credentials over the network.
    Layout();
    if (!IsWindowVisible(app.playWeb) || !IsWindowVisible(app.playWorld) ||
        IsWindowVisible(app.back)) return false;
    app.mode = Mode::Web;
    Layout();
    if (!IsWindowVisible(app.back) || !IsWindowVisible(app.refresh) ||
        !IsWindowVisible(app.browser) || IsWindowVisible(app.playWorld))
        return false;
    app.webError = true;
    app.webRuntimeMissing = true;
    Layout();
    if (!IsWindowVisible(app.runtimeSetup)) return false;
    app.webError = false;
    app.webRuntimeMissing = false;
    Layout();
    if (IsWindowVisible(app.runtimeSetup)) return false;
    ReturnToMenu();
    if (!IsWindowVisible(app.playWeb) || IsWindowVisible(app.back) ||
        IsWindowVisible(app.runtimeSetup))
        return false;

    // A purpose-built no-save fixture named PrimalboundWorld.exe is invoked
    // through exactly the production CreateProcess/WaitForSingleObject path.
    StartWorld();
    if (!app.worldRunning || app.mode != Mode::World) return false;
    const ULONGLONG deadline = GetTickCount64() + 12000;
    while (app.worldRunning && GetTickCount64() < deadline) {
        MSG message{};
        while (PeekMessageW(&message, nullptr, 0, 0, PM_REMOVE)) {
            TranslateMessage(&message);
            DispatchMessageW(&message);
        }
        Sleep(20);
    }
    return !app.worldRunning && app.mode == Mode::Menu &&
           IsWindowVisible(window) && IsWindowVisible(app.playWeb);
}

int WINAPI wWinMain(HINSTANCE instance, HINSTANCE, PWSTR arguments, int show) {
    // CI-compatible dependency-independent smoke: no UI or account/network call.
    if (arguments && wcscmp(arguments, L"--pb-u01-selfcheck") == 0) {
        return (IsTrustedWebUrl(kWebGameUrl) &&
                IsTrustedWebUrl(L"https://www.primalboundgame.com/web/") &&
                !IsTrustedWebUrl(L"https://primalbound-cloud-preview.onrender.com.evil.test/") &&
                IsTrustedWebUrl(L"https://steamcommunity.com/openid/login") &&
                !IsTrustedWebUrl(L"https://primalboundgame.com.evil.test/web/") &&
                !IsTrustedWebUrl(L"https://evil.test@primalboundgame.com/web/") &&
                !IsTrustedWebUrl(L"http://primalboundgame.com/web/") &&
                !IsTrustedWebUrl(L"file:///C:/secrets.txt") &&
                !SafeHttpsHost(kNotesUrl).empty() &&
                SafeHttpsHost(kWebView2RuntimeUrl) == L"developer.microsoft.com") ? 0 : 1;
    }
    const HRESULT com = CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);
    if (FAILED(com)) {
        MessageBoxW(nullptr, L"Primalbound could not initialize Windows COM.",
                    L"Primalbound", MB_OK | MB_ICONERROR);
        return 1;
    }
    WNDCLASSEXW cls{};
    cls.cbSize = sizeof(cls);
    cls.hInstance = instance;
    cls.lpszClassName = kWindowClass;
    cls.lpfnWndProc = WindowProc;
    cls.hCursor = LoadCursorW(nullptr, IDC_ARROW);
    cls.hIcon = LoadIconW(nullptr, IDI_APPLICATION);
    if (!RegisterClassExW(&cls)) {
        CoUninitialize();
        return 1;
    }
    HWND window = CreateWindowExW(0, kWindowClass, L"Primalbound",
                WS_OVERLAPPEDWINDOW, CW_USEDEFAULT, CW_USEDEFAULT, 1280, 760,
                nullptr, nullptr, instance, nullptr);
    if (!window) {
        CoUninitialize();
        return 1;
    }
    app.updatedOnLaunch = arguments && wcscmp(arguments, L"--updated") == 0;
    ShowWindow(window, show == SW_HIDE ? SW_SHOWNORMAL : show);
    UpdateWindow(window);
    // Separate isolated Windows UI check. It requires a disposable World
    // executable and a sentinel in the same temporary folder, and performs
    // no Web navigation or player-save operation.
    if (arguments && wcscmp(arguments, L"--pb-u01-ui-selfcheck") == 0) {
        const bool success = RunIsolatedWindowSmoke(window);
        DestroyWindow(window);
        CoUninitialize();
        return success ? 0 : 6;
    }
    MSG msg{};
    while (GetMessageW(&msg, nullptr, 0, 0) > 0) {
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }
    CoUninitialize();
    return static_cast<int>(msg.wParam);
}
