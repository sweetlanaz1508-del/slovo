# Запуск «Слово» + интернет-адрес для учеников. Окно не закрывайте, пока идут занятия.
$ErrorActionPreference = 'Continue'
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
$port = 4173
$dataDir = Join-Path $root 'data'
New-Item -ItemType Directory -Force -Path $dataDir | Out-Null
$addrFile = Join-Path $dataDir 'public-url.txt'
$log = Join-Path $dataDir 'tunnel.log'
Set-Content -Path $addrFile -Value '' -NoNewline
Remove-Item $log -ErrorAction SilentlyContinue

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Host 'Не найден Node.js. Скачайте версию 22 или новее с https://nodejs.org и запустите ярлык снова.' -ForegroundColor Yellow
  Read-Host 'Нажмите Enter'; exit 1
}

Write-Host 'Запускаю «Слово»…'
$server = Start-Process -FilePath 'node' -ArgumentList 'src/server.js' -WorkingDirectory $root -PassThru -WindowStyle Minimized
Start-Sleep -Seconds 2

function Read-Log {
  if (-not (Test-Path $log)) { return '' }
  try {
    $fs = [System.IO.File]::Open($log, 'Open', 'Read', 'ReadWrite')
    $sr = New-Object System.IO.StreamReader($fs)
    $t = $sr.ReadToEnd(); $sr.Close(); $fs.Close(); return $t
  } catch { return '' }
}

$url = ''
$tunnel = $null
if (Get-Command cloudflared -ErrorAction SilentlyContinue) {
  Write-Host 'Открываю адрес для учеников (cloudflared)…'
  $tunnel = Start-Process -FilePath 'cloudflared' -ArgumentList "tunnel --url http://127.0.0.1:$port --no-autoupdate" -PassThru -WindowStyle Hidden -RedirectStandardError $log
  $re = 'https://[a-z0-9-]+\.trycloudflare\.com'
} elseif (Get-Command ssh -ErrorAction SilentlyContinue) {
  Write-Host 'Открываю адрес для учеников (ssh)…'
  $tunnel = Start-Process -FilePath 'ssh' -ArgumentList "-o ServerAliveInterval=30 -o StrictHostKeyChecking=accept-new -R 80:127.0.0.1:$port nokey@localhost.run" -PassThru -WindowStyle Hidden -RedirectStandardOutput $log
  $re = 'https://[a-z0-9]+\.lhr\.life'
}

if ($tunnel) {
  for ($i = 0; $i -lt 40 -and -not $url; $i++) {
    Start-Sleep -Seconds 1
    $m = [regex]::Match((Read-Log), $re)
    if ($m.Success) { $url = $m.Value }
  }
}

if ($url) {
  Set-Content -Path $addrFile -Value $url -NoNewline
  Write-Host ''
  Write-Host "Готово. Адрес для учеников: $url" -ForegroundColor Green
  Write-Host 'Все ссылки в платформе (звонок, диагностика, отчёт) уже строятся с этим адресом.'
} else {
  Write-Host ''
  Write-Host 'Платформа работает у вас на компьютере. Адрес для учеников получить не удалось.' -ForegroundColor Yellow
  Write-Host 'Установите cloudflared: откройте PowerShell и выполните  winget install Cloudflare.cloudflared  — затем запустите ярлык снова.'
  Write-Host 'Пока ученикам можно давать ссылку Яндекс Телемоста.'
}

Start-Process 'http://127.0.0.1:4173'
Write-Host ''
Write-Host 'Не закрывайте это окно, пока идёт занятие. Чтобы остановить SLOVO, закройте окно или нажмите Ctrl+C.'
try {
  while (-not $server.HasExited) { Start-Sleep -Seconds 5 }
} finally {
  Set-Content -Path $addrFile -Value '' -NoNewline
  if ($tunnel -and -not $tunnel.HasExited) { Stop-Process -Id $tunnel.Id -Force -ErrorAction SilentlyContinue }
  if ($server -and -not $server.HasExited) { Stop-Process -Id $server.Id -Force -ErrorAction SilentlyContinue }
}
