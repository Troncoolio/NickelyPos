@echo off
rem =====================================================================
rem  Nickely POS - Crea el usuario, la base de datos y las tablas.
rem  Pedira la contrasena del superusuario "postgres" (la que elegiste
rem  al instalar PostgreSQL).
rem =====================================================================
setlocal
cd /d "%~dp0"
set PGCLIENTENCODING=UTF8

rem Busca psql.exe en el PATH o en la instalacion por defecto.
set "PSQL="
for /f "delims=" %%p in ('where psql 2^>nul') do if not defined PSQL set "PSQL=%%p"
if not defined PSQL for /d %%d in ("%ProgramFiles%\PostgreSQL\*") do if exist "%%d\bin\psql.exe" set "PSQL=%%d\bin\psql.exe"
if not defined PSQL (
    echo No se encontro psql.exe. Instala PostgreSQL o agrega su carpeta bin al PATH.
    pause
    exit /b 1
)
echo Usando: %PSQL%
echo.

echo [1/3] Creando usuario "nickely" y base "nickely_db"...
"%PSQL%" -h localhost -U postgres -v ON_ERROR_STOP=1 -f 01_create_db.sql
if errorlevel 1 goto error

echo [2/3] Creando tablas...
set PGPASSWORD=nickely123
"%PSQL%" -h localhost -U nickely -d nickely_db -v ON_ERROR_STOP=1 -f 02_schema.sql
if errorlevel 1 goto error

choice /M "[3/3] Cargar productos de ejemplo"
if errorlevel 2 goto fin
"%PSQL%" -h localhost -U nickely -d nickely_db -v ON_ERROR_STOP=1 -f 03_datos_ejemplo.sql
if errorlevel 1 goto error

:fin
echo.
echo Base de datos lista.
pause
exit /b 0

:error
echo.
echo ERROR al configurar la base de datos. Revisa los mensajes de arriba.
pause
exit /b 1
