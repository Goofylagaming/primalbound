#include <windows.h>
#include <stdio.h>

int WINAPI WinMain(HINSTANCE instance, HINSTANCE previous, LPSTR arguments, int show) {
    FILE *receipt;
    if (fopen_s(&receipt, "arguments.tmp", "w") != 0) return 1;
    fputs(arguments, receipt);
    fclose(receipt);
    return MoveFileA("arguments.tmp", "arguments.txt") ? 0 : 1;
}
