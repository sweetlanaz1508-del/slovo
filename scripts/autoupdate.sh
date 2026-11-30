#!/usr/bin/env bash
# Платформа + автообновление из GitHub (для Codespaces).
# Каждые 20 секунд забирает новые правки; сервер перезапускается сам (node --watch).
cd "$(dirname "$0")/.." || exit 1
pkill -f "node.*src/server.js" 2>/dev/null
pkill -f "autoupdate-loop" 2>/dev/null
nohup npm run dev > /tmp/slovo.log 2>&1 &
( exec -a autoupdate-loop bash -c 'while true; do sleep 20; git pull --ff-only -q >/tmp/slovo-pull.log 2>&1; done' ) >/dev/null 2>&1 &
echo "Платформа запущена, правки подтягиваются каждые 20 секунд. Обновите страницу (Ctrl+F5), чтобы увидеть изменения."
