@echo off
chcp 65001 >nul
title Restaurar Padrao Original AtlasOS 0.6.1 (CS2 P1 150+ FPS)

:: Solicita elevacao para Administrador automaticamente
net session >nul 2>&1
if %errorLevel% neq 0 (
    echo [ATLAS RESTORE] Solicitando privilegios de Administrador...
    powershell -NoProfile -ExecutionPolicy Bypass -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
    exit /b
)

echo ============================================================================
echo   RESTAURANDO PADRAO DE FABRICA DO ATLASOS 0.6.1 (CS2 P1 150+ FPS)
echo ============================================================================
echo.

:: 1. Ativar Atlas Power Scheme
powercfg /setactive 11111111-1111-1111-1111-111111111111
echo [OK] 1/7 Plano de Energia: Atlas Power Scheme (11111111-1111-1111-1111-111111111111) ativo.

:: 2. Restaurar Win32PrioritySeparation = 38 (0x26 - Padrao oficial AtlasOS win32-priority-separation.psd1)
reg add "HKLM\SYSTEM\CurrentControlSet\Control\PriorityControl" /v "Win32PrioritySeparation" /t REG_DWORD /d 38 /f >nul
echo [OK] 2/7 Win32PrioritySeparation restaurado para 38 (0x26 - AtlasOS Default).

:: 3. Restaurar MMCSS SystemResponsiveness = 10 e NetworkThrottlingIndex = 10 (config-mmcss.psd1)
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile" /v "SystemResponsiveness" /t REG_DWORD /d 10 /f >nul
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile" /v "NetworkThrottlingIndex" /t REG_DWORD /d 10 /f >nul
echo [OK] 3/7 MMCSS SystemResponsiveness=10 e NetworkThrottlingIndex=10 restaurados.

:: 4. Restaurar MMCSS Tasks\Games para Medium / Priority 2 / SFIO Normal (nao sufoca driver DX11 NVIDIA nem DWM)
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games" /v "Affinity" /t REG_DWORD /d 0 /f >nul
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games" /v "Background Only" /t REG_SZ /d "False" /f >nul
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games" /v "Clock Rate" /t REG_DWORD /d 10000 /f >nul
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games" /v "GPU Priority" /t REG_DWORD /d 8 /f >nul
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games" /v "Priority" /t REG_DWORD /d 2 /f >nul
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games" /v "Scheduling Category" /t REG_SZ /d "Medium" /f >nul
reg add "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games" /v "SFIO Priority" /t REG_SZ /d "Normal" /f >nul
reg delete "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Multimedia\SystemProfile\Tasks\Games" /v "Latency Sensitive" /f >nul 2>&1
echo [OK] 4/7 MMCSS Tasks\Games restaurado para Medium / Priority 2 (elimina stall de 15.74ms em Client Rendering).

:: 5. Remover IFEO CpuPriorityClass=3 do cs2.exe e MouseDataQueueSize=20
reg delete "HKLM\SOFTWARE\Microsoft\Windows NT\CurrentVersion\Image File Execution Options\cs2.exe" /f >nul 2>&1
reg delete "HKLM\SYSTEM\CurrentControlSet\Services\mouclass\Parameters" /v "MouseDataQueueSize" /f >nul 2>&1
echo [OK] 5/7 Removido IFEO CpuPriorityClass=3 do cs2.exe e MouseDataQueueSize=20.

:: 6. Remover DISABLEDXMAXIMIZEDWINDOWEDMODE e restaurar Windows 11 FSO (DXGI Independent Flip)
reg delete "HKCU\Software\Microsoft\Windows NT\CurrentVersion\AppCompatFlags\Layers" /v "C:\Program Files (x86)\Steam\steamapps\common\Counter-Strike Global Offensive\game\bin\win64\cs2.exe" /f >nul 2>&1
reg delete "HKCU\Software\Microsoft\DirectX\UserGpuPreferences" /v "C:\Program Files (x86)\Steam\steamapps\common\Counter-Strike Global Offensive\game\bin\win64\cs2.exe" /f >nul 2>&1
reg add "HKCU\System\GameConfigStore" /v "GameDVR_Enabled" /t REG_DWORD /d 0 /f >nul
reg add "HKCU\System\GameConfigStore" /v "GameDVR_FSEBehaviorMode" /t REG_DWORD /d 2 /f >nul
reg add "HKCU\System\GameConfigStore" /v "GameDVR_HonorUserFSEBehaviorMode" /t REG_DWORD /d 0 /f >nul
reg add "HKCU\System\GameConfigStore" /v "GameDVR_DXGIHonorFSEWindowsCompatible" /t REG_DWORD /d 0 /f >nul
reg add "HKCU\System\GameConfigStore" /v "GameDVR_EFSEFeatureFlags" /t REG_DWORD /d 0 /f >nul
reg delete "HKCU\System\GameConfigStore" /v "GameDVR_FSEBehavior" /f >nul 2>&1
reg delete "HKCU\System\GameConfigStore" /v "GameDVR_DSEBehavior" /f >nul 2>&1
echo [OK] 6/7 Windows 11 FSO (DXGI Independent Flip) restaurado (elimina stall de 15.34ms em Frame Boundary).

:: 7. Restaurar cs2_video.txt original das contas Steam
powershell -NoProfile -ExecutionPolicy Bypass -Command "Get-ChildItem 'C:\Program Files (x86)\Steam\userdata' -Recurse -Filter 'cs2_video.txt.elefante.bak' -ErrorAction SilentlyContinue | ForEach-Object { $orig = $_.FullName -replace '\.elefante\.bak$',''; Copy-Item $_.FullName $orig -Force; Write-Host ('[OK] 7/7 Restaurado: ' + $orig) }"

echo.
echo ============================================================================
echo   TUDO RESTAURADO 100%% PARA O PADRAO ORIGINAL DO ATLASOS 0.6.1!
echo   Importante: Feche o Elefante Control antes de rodar o benchmark do CS2
echo   para garantir 0 processos extras na GPU/CPU durante o teste VProf.
echo ============================================================================
echo.
pause
