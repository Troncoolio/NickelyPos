@echo off
rem Crea un acceso directo a iniciar-nickely.bat en la carpeta de Inicio
rem del usuario actual (shell:startup), para que el sistema arranque solo
rem al iniciar sesion en Windows.
setlocal
set "ROOT=%~dp0"
set "LNK=%APPDATA%\Microsoft\Windows\Start Menu\Programs\Startup\Nickely POS.lnk"

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$s = (New-Object -ComObject WScript.Shell).CreateShortcut($env:LNK);" ^
  "$s.TargetPath = Join-Path $env:ROOT 'iniciar-nickely.bat';" ^
  "$s.WorkingDirectory = $env:ROOT;" ^
  "$s.WindowStyle = 7;" ^
  "$s.Description = 'Inicia Nickely POS';" ^
  "$s.Save()"

if exist "%LNK%" (
    echo Auto-arranque instalado:
    echo   %LNK%
    echo Nickely POS se iniciara automaticamente al iniciar sesion.
) else (
    echo No se pudo crear el acceso directo. Usa el metodo manual del README.
)
pause
