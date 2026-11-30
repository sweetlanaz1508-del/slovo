@echo off
chcp 65001 >nul
title Слово — адрес для ученика (туннель)
echo.
echo  Сначала запустите платформу (start.cmd) и не закрывайте её окно.
echo  Этот скрипт даёт временный https-адрес, чтобы ученик открыл ссылку
echo  со своего компьютера или iPad из любой сети. Закройте окно — адрес перестанет работать.
echo.
where cloudflared >nul 2>nul
if %errorlevel%==0 (
  echo  Способ 1: cloudflared. Найдите в окне адрес вида https://....trycloudflare.com
  cloudflared tunnel --url http://127.0.0.1:4173
  goto :eof
)
where ssh >nul 2>nul
if %errorlevel%==0 (
  echo  Способ 2: ssh. Найдите в окне адрес вида https://....lhr.life
  echo  Если спросит про fingerprint — напишите yes и нажмите Enter.
  ssh -o ServerAliveInterval=30 -R 80:127.0.0.1:4173 nokey@localhost.run
  goto :eof
)
echo  Не найден ни cloudflared, ни ssh. Скажите мне — подскажу, как поставить.
pause
