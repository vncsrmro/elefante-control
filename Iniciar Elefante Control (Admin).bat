@echo off
chcp 65001 >nul
title Elefante Control v2.0 PRO (Admin Launcher)

:: Verifica se ja esta rodando como Administrador
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [ELEFANTE CONTROL] Solicitando privilegios de Administrador...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

cd /d "%~dp0"

:: Restaura silenciosamente as chaves do AtlasOS 0.6.1 para garantir P1 150+ FPS
powercfg /setactive 11111111-1111-1111-1111-111111111111 >nul 2>&1
reg add "HKLM\SYSTEM\CurrentControlSet\Control\PriorityControl" /v "Win32PrioritySeparation" /t REG_DWORD /d 38 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile" /v "SystemResponsiveness" /t REG_DWORD /d 10 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile" /v "NetworkThrottlingIndex" /t REG_DWORD /d 10 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games" /v "Priority" /t REG_DWORD /d 2 /f >nul 2>&1
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games" /v "Scheduling Category" /t REG_SZ /d "Medium" /f >nul 2>&1
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games" /v "SFIO Priority" /t REG_SZ /d "Normal" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games" /v "Latency Sensitive" /f >nul 2>&1
reg delete "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Image File Execution Options\cs2.exe" /f >nul 2>&1
reg delete "HKLM\SYSTEM\CurrentControlSet\Services\mouclass\Parameters" /v "MouseDataQueueSize" /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\Windows NT\CurrentVersion\AppCompatFlags\Layers" /v "C:\Program Files (x86)\Steam\steamapps\common\Counter-Strike Global Offensive\game\bin\win64\cs2.exe" /f >nul 2>&1

:: Configura caches e temp no drive R:\ conforme regra global
set "TEMP=R:\dev\temp"
set "TMP=R:\dev\temp"
set "NPM_CONFIG_CACHE=R:\dev\cache\npm"
set "ELECTRON_CACHE=R:\dev\cache\electron"
set "ELECTRON_BUILDER_CACHE=R:\dev\cache\electron-builder"

:: Inicia via Electron compilado local (sempre atualizado com o ultimo build)
if exist "%~dp0node_modules\electron\dist\electron.exe" (
    echo [ELEFANTE CONTROL] Iniciando Elefante Control v2.0 PRO como Administrador...
    start "" "%~dp0node_modules\electron\dist\electron.exe" "%~dp0"
    exit /b
)

if exist "%~dp0release\win-unpacked\Elefante Control.exe" (
    echo [ELEFANTE CONTROL] Iniciando executavel nativo como Administrador...
    start "" "%~dp0release\win-unpacked\Elefante Control.exe"
    exit /b
)

echo [ERRO] Electron nao encontrado. Executando npm start...
call npm start
pause
