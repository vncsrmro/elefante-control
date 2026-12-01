@echo off
chcp 65001 >nul
title Elefante Control — Launcher & Instalador de Dependencias

:: Solicita Administrador automaticamente
net session >nul 2>&1
if %errorLevel% neq 0 (
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

cd /d "%~dp0"

echo ============================================================================
echo   ELEFANTE CONTROL PRO — LAUNCHER ^& VERIFICADOR DE DEPENDENCIAS
echo ============================================================================
echo.
echo [1/3] Verificando Visual C++ Redistributable 2015-2022 x64...
reg query "HKLM\SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64" /v Installed >nul 2>&1
if %errorLevel% neq 0 (
    echo       Instalando Visual C++ Redistributable via Winget...
    winget install --id Microsoft.VCRedist.2015+.x64 -e --accept-package-agreements --accept-source-agreements --silent
) else (
    echo       [OK] Visual C++ Redistributable x64 ja instalado.
)

echo [2/3] Verificando Microsoft Edge WebView2 / Runtime...
reg query "HKLM\SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" >nul 2>&1
if %errorLevel% neq 0 (
    echo       [INFO] WebView2 opcional nao detectado; usando motor nativo.
) else (
    echo       [OK] WebView2 Runtime detectado.
)

echo [3/3] Iniciando Elefante Control v2.0 PRO...
call "%~dp0Iniciar Elefante Control (Admin).bat"
