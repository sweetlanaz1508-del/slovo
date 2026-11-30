#!/usr/bin/env bash
# Установка «Слово» на сервер (Ubuntu 22.04 / 24.04). Запускать от root:  bash deploy/install.sh [адрес-сайта]
# Что делает: ставит Node.js, веб-сервер Caddy (https-сертификат сам), ретранслятор видео coturn,
# настраивает автозапуск, защиту (файрвол) и ночные копии. Повторный запуск = обновление, данные не трогает.
set -euo pipefail

APP=/opt/slovo
SRC="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DOMAIN="${1:-}"

say() { printf '\n\033[1;34m== %s\033[0m\n' "$*"; }
die() { printf '\n\033[1;31mОШИБКА: %s\033[0m\n' "$*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || die "Запустите от root: sudo bash deploy/install.sh"
[ -f "$SRC/src/server.js" ] || die "Не нашёл файлы платформы рядом со скриптом (ожидал $SRC/src/server.js)"
command -v apt-get >/dev/null || die "Нужен сервер Ubuntu или Debian"

export DEBIAN_FRONTEND=noninteractive

# ---- внешний адрес сервера -------------------------------------------------
IP="$(curl -fsS4 --max-time 8 https://api.ipify.org 2>/dev/null || curl -fsS4 --max-time 8 https://ifconfig.me 2>/dev/null || true)"
[ -n "$IP" ] || IP="$(ip route get 1.1.1.1 2>/dev/null | awk '{for(i=1;i<=NF;i++) if($i=="src") print $(i+1)}' | head -1 || true)"
[ -n "$IP" ] || IP="$(hostname -I | awk '{print $1}')"
[ -n "$IP" ] || die "Не удалось определить IP сервера"
if [ -z "$DOMAIN" ]; then
  DOMAIN="$(echo "$IP" | tr . -).sslip.io"
  say "Своего домена не указано. Временный адрес: $DOMAIN (потом можно заменить на свой)"
fi
DOMAIN="${DOMAIN#https://}"; DOMAIN="${DOMAIN%/}"
echo "$DOMAIN" | grep -Eq '^[A-Za-z0-9.-]+$' || die "Адрес сайта указан неверно: $DOMAIN"

# ---- пакеты ------------------------------------------------------------------
say "Ставлю нужные программы"
apt-get update -y
apt-get install -y curl ca-certificates xz-utils ufw caddy coturn cron openssl

# ---- Node.js 22 --------------------------------------------------------------
need_node=1
if command -v node >/dev/null 2>&1; then
  v="$(node -p 'process.versions.node.split(".").map(Number)[0]*1000+process.versions.node.split(".").map(Number)[1]')"
  [ "$v" -ge 22005 ] && need_node=0
fi
if [ "$need_node" -eq 1 ]; then
  say "Ставлю Node.js 22"
  case "$(uname -m)" in x86_64) ARCH=x64;; aarch64) ARCH=arm64;; *) die "Неподдерживаемый процессор $(uname -m)";; esac
  ok=0
  for BASE in "https://nodejs.org/dist/latest-v22.x" "https://registry.npmmirror.com/-/binary/node/latest-v22.x" "https://mirrors.huaweicloud.com/nodejs/latest-v22.x"; do
    TMP="$(mktemp -d)"
    if curl -fsSL --max-time 30 "$BASE/SHASUMS256.txt" -o "$TMP/sums"; then
      FILE="$(grep -E "node-v[0-9.]+-linux-$ARCH\.tar\.xz$" "$TMP/sums" | awk '{print $2}' | head -1 || true)"
      SUM="$(grep " $FILE\$" "$TMP/sums" | awk '{print $1}' | head -1 || true)"
      if [ -n "$FILE" ] && curl -fSL --max-time 600 "$BASE/$FILE" -o "$TMP/$FILE"; then
        if echo "$SUM  $TMP/$FILE" | sha256sum -c - >/dev/null 2>&1; then
          rm -rf /opt/node && mkdir -p /opt/node && tar -xJf "$TMP/$FILE" -C /opt/node --strip-components=1
          ln -sf /opt/node/bin/node /usr/local/bin/node
          ln -sf /opt/node/bin/npm /usr/local/bin/npm
          ok=1; rm -rf "$TMP"; break
        fi
      fi
    fi
    rm -rf "$TMP"
  done
  [ "$ok" -eq 1 ] || die "Не удалось скачать Node.js. Проверьте интернет на сервере и запустите скрипт ещё раз"
fi
node -v

# ---- файлы платформы -----------------------------------------------------------
say "Копирую платформу в $APP"
id slovo >/dev/null 2>&1 || useradd --system --home "$APP" --shell /usr/sbin/nologin slovo
mkdir -p "$APP/data"
tar -C "$SRC" --exclude=./data --exclude=./node_modules --exclude=./.git -cf - . | tar -C "$APP" -xf -
chown -R slovo:slovo "$APP"
chmod 750 "$APP/data"

# ---- секреты (создаются один раз) -------------------------------------------------
ENVF=/etc/slovo.env
if [ ! -f "$ENVF" ]; then
  TURN_SECRET="$(openssl rand -hex 24)"
  cat > "$ENVF" <<ENV
PORT=4173
HOST=127.0.0.1
SLOVO_TURN_HOST=$DOMAIN
SLOVO_TURN_SECRET=$TURN_SECRET
ENV
  chmod 600 "$ENVF"
else
  sed -i "s/^SLOVO_TURN_HOST=.*/SLOVO_TURN_HOST=$DOMAIN/" "$ENVF"
  TURN_SECRET="$(grep '^SLOVO_TURN_SECRET=' "$ENVF" | cut -d= -f2 || true)"
fi

# ---- видео-ретранслятор (coturn) ------------------------------------------------------
say "Настраиваю видеосвязь (coturn)"
cat > /etc/turnserver.conf <<TURN
listening-port=3478
fingerprint
use-auth-secret
static-auth-secret=$TURN_SECRET
realm=$DOMAIN
server-name=$DOMAIN
external-ip=$IP
min-port=49152
max-port=49300
no-multicast-peers
no-cli
no-tlsv1
no-tlsv1_1
denied-peer-ip=10.0.0.0-10.255.255.255
denied-peer-ip=172.16.0.0-172.31.255.255
denied-peer-ip=192.168.0.0-192.168.255.255
denied-peer-ip=127.0.0.0-127.255.255.255
total-quota=100
TURN
if [ -f /etc/default/coturn ]; then sed -i 's/^#\?TURNSERVER_ENABLED=.*/TURNSERVER_ENABLED=1/' /etc/default/coturn; fi
systemctl enable coturn >/dev/null 2>&1 || true
systemctl restart coturn

# ---- автозапуск платформы ----------------------------------------------------------------
say "Настраиваю автозапуск"
cat > /etc/systemd/system/slovo.service <<UNIT
[Unit]
Description=Слово — платформа репетитора
After=network-online.target

[Service]
User=slovo
WorkingDirectory=$APP
EnvironmentFile=$ENVF
ExecStart=/usr/local/bin/node src/server.js
Restart=always
RestartSec=3
NoNewPrivileges=true
ProtectSystem=full
ReadWritePaths=$APP/data

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable slovo >/dev/null
systemctl restart slovo

# ---- адрес для учеников: ссылки в платформе будут строиться с ним --------------------------
echo -n "https://$DOMAIN" > "$APP/data/public-url.txt"
chown slovo:slovo "$APP/data/public-url.txt"

# ---- сайт с https (Caddy) -----------------------------------------------------------------------
say "Настраиваю сайт и https-сертификат"
cat > /etc/caddy/Caddyfile <<CADDY
$DOMAIN {
  encode gzip
  reverse_proxy 127.0.0.1:4173
}
CADDY
systemctl enable caddy >/dev/null 2>&1 || true
systemctl restart caddy

# ---- защита: открыты только нужные порты ---------------------------------------------------------------
say "Включаю файрвол"
ufw allow 22/tcp >/dev/null
ufw allow 80/tcp >/dev/null
ufw allow 443/tcp >/dev/null
ufw allow 3478/tcp >/dev/null
ufw allow 3478/udp >/dev/null
ufw allow 49152:49300/udp >/dev/null
ufw --force enable >/dev/null

# ---- пароль преподавателя ----------------------------------------------------------------------------------
if [ ! -f "$APP/data/access.json" ]; then
  say "Пароль для входа в ваш кабинет"
  PASS="${SLOVO_PASSWORD:-}"
  if [ -z "$PASS" ] && [ -t 0 ]; then
    read -r -s -p "Придумайте пароль (не короче 8 символов) или нажмите Enter, чтобы я создал его: " PASS; echo
  fi
  if [ "${#PASS}" -lt 8 ]; then PASS="$(openssl rand -base64 12 | tr -d '/+=' | cut -c1-12)"; GENERATED=1; fi
  (cd "$APP" && runuser -u slovo -- node scripts/set-code.mjs "$PASS" >/dev/null)
  SHOW_PASS="$PASS"
else
  SHOW_PASS="(остался прежний)"
fi

# ---- ночные копии ----------------------------------------------------------------------------------------------
cat > /etc/cron.d/slovo-backup <<CRON
30 3 * * * slovo cd $APP && /usr/local/bin/node scripts/backup.mjs >> $APP/data/backup.log 2>&1
CRON
chmod 644 /etc/cron.d/slovo-backup

# ---- проверка ----------------------------------------------------------------------------------------------------------
sleep 3
if curl -fsS --max-time 10 "http://127.0.0.1:4173/api/health" >/dev/null; then
  OKS="работает"
else
  OKS="НЕ отвечает: посмотрите  journalctl -u slovo -n 40"
fi

cat <<DONE

==================================================================
 Готово. Платформа: $OKS
 Адрес вашего кабинета:  https://$DOMAIN
 Пароль для входа:       $SHOW_PASS
 (запишите пароль; поменять можно командой  sudo -u slovo node $APP/scripts/set-code.mjs НОВЫЙ_ПАРОЛЬ  из папки $APP)

 Ссылки для учеников (звонок, диагностика, отчёт) теперь строятся с этим адресом.
 Первый https-сертификат выпускается за 1-2 минуты: если сайт сразу не открылся, подождите и обновите страницу.
 Копии базы делаются каждую ночь в $APP/data/backups
==================================================================
DONE
