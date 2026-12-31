@echo off
setlocal
chcp 65001 >nul

set "SERVICE_NAME=GameCute"
set "NSSM_FALLBACK=D:\Service\nssm-2.24\win64\nssm.exe"

:: Tu dong xin quyen Administrator (UAC) neu chua chay voi quyen admin
net session >nul 2>&1
if errorlevel 1 (
  echo Dang yeu cau quyen Administrator...
  if "%~1"=="" (
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs"
  ) else (
    powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -ArgumentList '%*' -Verb RunAs"
  )
  exit /b
)

cd /d "%~dp0"

set "NO_PAUSE=0"
for %%A in (%*) do (
  if /i "%%~A"=="--nopause" set "NO_PAUSE=1"
)

echo ==================================================
echo   BBiSummer Princess - Pull, Build ^& Restart NSSM
echo ==================================================
echo.

where git >nul 2>&1
if errorlevel 1 (
  echo [LOI] Khong tim thay Git.
  goto :fail
)

where npm >nul 2>&1
if errorlevel 1 (
  echo [LOI] Khong tim thay npm ^(Node.js 22+^).
  goto :fail
)

set "NSSM=nssm"
where nssm >nul 2>&1
if errorlevel 1 (
  if exist "%NSSM_FALLBACK%" (
    set "NSSM=%NSSM_FALLBACK%"
  ) else (
    echo [LOI] Khong tim thay nssm trong PATH hoac %NSSM_FALLBACK%.
    goto :fail
  )
)

echo [1/4] Dang pull code moi nhat ^(git pull^)...
git pull
if errorlevel 1 goto :fail
echo.

if not exist "node_modules" (
  echo [*] Chua co node_modules, dang chay npm install...
  call npm install
  if errorlevel 1 goto :fail
  echo.
)

echo [2/4] Dang build client ^(npm run build^)...
call npm run build
if errorlevel 1 goto :fail
echo.

echo [3/4] Dang build server LAN ^(npm run build:server^)...
call npm run build:server
if errorlevel 1 goto :fail
echo.

echo [4/4] Dang khoi dong lai service %SERVICE_NAME% bang NSSM...
"%NSSM%" restart "%SERVICE_NAME%"
if errorlevel 1 goto :fail
echo.
"%NSSM%" status "%SERVICE_NAME%"
echo.

echo ==================================================
echo   HOAN TAT!
echo   - Client  : dist\
echo   - Server  : dist-server\main.js
echo   - Service : %SERVICE_NAME% ^(da restart^)
echo ==================================================
if "%NO_PAUSE%"=="0" pause
exit /b 0

:fail
echo.
echo ==================================================
echo   [THAT BAI] Qua trinh cap nhat gap loi!
echo ==================================================
if "%NO_PAUSE%"=="0" pause
exit /b 1
