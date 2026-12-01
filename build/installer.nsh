!macro customInstall
  ; Verifica silenciosamente se o Visual C++ Redistributable 2015-2022 x64 esta presente;
  ; caso nao esteja em um Windows recem-formatado, solicita ao winget em background sem travar o instalador.
  ReadRegDWORD $0 HKLM "SOFTWARE\Microsoft\VisualStudio\14.0\VC\Runtimes\x64" "Installed"
  StrCmp $0 1 vc_done
    nsExec::ExecToLog 'cmd.exe /c winget install --id Microsoft.VCRedist.2015+.x64 -e --accept-package-agreements --accept-source-agreements --silent'
  vc_done:
!macroend
