@echo off
setlocal
title FarmaStock
cd /d "%~dp0"
set NG_CLI_ANALYTICS=false

where node >nul 2>nul
if errorlevel 1 (
  echo Falta instalar Node.js 24 o 22 LTS. Descarguelo de https://nodejs.org
  echo Despues vuelva a abrir este archivo.
  pause
  exit /b 1
)

if not exist "node_modules\@angular\cli" (
  echo Instalando la web. Solo pasa la primera vez y necesita internet...
  call npm ci || goto :error
)
if not exist "api\node_modules\tsx" (
  echo Instalando la API...
  call npm ci --prefix api || goto :error
)

for %%E in ("node_modules\@esbuild\win32-x64\esbuild.exe" "api\node_modules\@esbuild\win32-x64\esbuild.exe") do (
  if exist %%E (%%E --version >nul 2>nul || goto :bloqueado)
)

echo Abriendo la API y la web en dos ventanas. No las cierre mientras use el sistema.
start "FarmaStock API" cmd /k npm run api
start "FarmaStock Web" cmd /k npm start

echo Esperando a que la web este lista...
set /a intentos=0
:esperar
curl -s -o nul http://localhost:4200 && goto :listo
set /a intentos+=1
if %intentos% geq 90 (
  echo La web no respondio. Revise los mensajes de las otras dos ventanas.
  pause
  exit /b 1
)
ping -n 3 127.0.0.1 >nul
goto :esperar

:listo
echo Listo: http://localhost:4200
if not defined SIN_NAVEGADOR start "" http://localhost:4200
exit /b 0

:error
echo.
echo No se pudo instalar. Revise la conexion a internet y vuelva a intentarlo.
pause
exit /b 1

:bloqueado
echo.
echo Windows no permitio ejecutar esbuild.exe, que Angular y la API necesitan.
echo Suele ser el Control inteligente de aplicaciones o el antivirus.
echo Revise el aviso en Seguridad de Windows. Otra opcion es usar Docker:
echo   docker compose up --build
pause
exit /b 1
