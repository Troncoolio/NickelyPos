@echo off
rem Recompila backend y frontend despues de cambiar codigo o configuracion
rem (por ejemplo frontend\src\config.js o frontend\.env).
setlocal
set "ROOT=%~dp0.."
call "%ROOT%\detener-nickely.bat"

echo Compilando backend...
cd /d "%ROOT%\backend"
call mvnw.cmd -B -DskipTests clean package
if errorlevel 1 goto error

echo Compilando frontend...
cd /d "%ROOT%\frontend"
call npm install --no-audit --no-fund
if errorlevel 1 goto error
call npm run build
if errorlevel 1 goto error

echo.
echo Compilacion terminada. Ejecuta iniciar-nickely.bat
pause
exit /b 0

:error
echo.
echo ERROR durante la compilacion. Revisa los mensajes de arriba.
pause
exit /b 1
