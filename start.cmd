@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Не найден Node.js. Скачайте версию 22 или новее с https://nodejs.org и запустите этот файл снова.
  pause
  exit /b 1
)
echo Запускаю «Слово». Не закрывайте это окно, пока работаете.
if exist data\public-url.txt break > data\public-url.txt
start "" "http://127.0.0.1:4173"
node src/server.js
pause
