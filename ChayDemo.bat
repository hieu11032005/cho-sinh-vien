@echo off
title Cho Sinh Vien - May chu demo
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo [LOI] May chua cai Node.js. Tai ban LTS tai https://nodejs.org roi chay lai file nay.
  pause
  exit /b 1
)

if not exist "server\node_modules" (
  echo Dang cai thu vien may chu, lan dau mat vai phut...
  pushd server & call npm install & popd
)
if not exist "client\node_modules" (
  echo Dang cai thu vien giao dien, lan dau mat vai phut...
  pushd client & call npm install & popd
)
if not exist "client\dist\index.html" (
  echo Dang dong goi giao dien...
  pushd client & call npm run build & popd
)

set PORT=4000
set SEED_DEMO=1
set ADMIN_EMAILS=admin@demo.local

echo.
echo ============================================================
echo  Cho Sinh Vien dang khoi dong tai http://localhost:4000
echo  Trinh duyet se tu mo sau vai giay.
echo  Ma OTP khi dang ky se hien trong cua so nay.
echo  Dong cua so nay de tat may chu.
echo ============================================================
echo.
start "" cmd /c "timeout /t 6 >nul & start http://localhost:4000"
node server\src\index.js
pause
