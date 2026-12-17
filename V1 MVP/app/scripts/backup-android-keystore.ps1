param(
  [string]$BackupRoot = (Join-Path $env:USERPROFILE 'BakeCostPro-Keystore-Backup'),
  [switch]$EasInteractive
)

$ErrorActionPreference = 'Stop'
$appDir = Split-Path -Parent $PSScriptRoot
$timestamp = Get-Date -Format 'yyyy-MM-dd_HH-mm-ss'
$destDir = Join-Path $BackupRoot $timestamp

Write-Host '=== BakeCost Pro: Резервная копия Android Keystore ===' -ForegroundColor Cyan
Write-Host "Каталог проекта: $appDir"

# 1. Проверка .gitignore
$gitignorePath = Join-Path $appDir '.gitignore'
$gitignoreRaw = if (Test-Path $gitignorePath) { Get-Content $gitignorePath -Raw } else { '' }
$hasKeystoreIgnore = ($gitignoreRaw -match '\*\.keystore') -and ($gitignoreRaw -match '\*\.jks')
if (-not $hasKeystoreIgnore) {
  Write-Warning 'В .gitignore отсутствуют правила *.keystore / *.jks — НЕ коммитьте ключи в Git!'
} else {
  Write-Host '[OK] .gitignore защищает *.keystore и *.jks от попадания в Git.' -ForegroundColor Green
}

# 2. Поиск локальных файлов keystore / jks без обхода node_modules / .git / .expo
$keyExts = @('.keystore', '.jks', '.p12')
$keyFiles = @()
$keyFiles += Get-ChildItem -Path $appDir -File -Force -ErrorAction SilentlyContinue |
  Where-Object { $keyExts -contains $_.Extension.ToLowerInvariant() }
$subDirs = Get-ChildItem -Path $appDir -Directory -Force -ErrorAction SilentlyContinue |
  Where-Object { $_.Name -notin @('node_modules', '.git', '.expo', 'dist', 'web-build') }
foreach ($dir in $subDirs) {
  $keyFiles += Get-ChildItem -Path $dir.FullName -Recurse -File -Force -ErrorAction SilentlyContinue |
    Where-Object { $keyExts -contains $_.Extension.ToLowerInvariant() }
}

if ($keyFiles -and $keyFiles.Count -gt 0) {
  New-Item -ItemType Directory -Path $destDir -Force | Out-Null
  $manifestLines = @(
    "BakeCost Pro Android Keystore Backup ($timestamp)",
    "Android Package: com.bakecostpro.app",
    "IMPORTANT: Never commit these files to Git. Store a copy in cloud vault / USB.",
    ""
  )

  foreach ($file in $keyFiles) {
    $targetPath = Join-Path $destDir $file.Name
    Copy-Item -Path $file.FullName -Destination $targetPath -Force
    $hash = (Get-FileHash -Path $targetPath -Algorithm SHA256).Hash
    $manifestLines += "File: $($file.Name)"
    $manifestLines += "Source: $($file.FullName)"
    $manifestLines += "SHA-256: $hash"
    $manifestLines += ""
    Write-Host "[SAVED] $($file.FullName) -> $targetPath" -ForegroundColor Green
  }

  $manifestPath = Join-Path $destDir 'README-RESTORE.txt'
  Set-Content -Path $manifestPath -Value ($manifestLines -join "`r`n") -Encoding UTF8
  Write-Host "[OK] Бэкап и памятка сохранены в: $destDir" -ForegroundColor Cyan
  exit 0
}

# 3. Если локальных файлов нет — проверяем Expo EAS Cloud Build
Write-Host '[INFO] Локальные *.keystore / *.jks не найдены (используется Expo EAS Managed/Cloud).' -ForegroundColor Yellow
Write-Host '       Чтобы выгрузить текущий боевой Android Keystore из облака Expo EAS:'
Write-Host '       1) Перейдите в папку бэкапа (вне Git):'
Write-Host "          mkdir `"$destDir`" -Force; cd `"$destDir`""
Write-Host '       2) Выполните:'
Write-Host '          npx --yes eas-cli credentials -p android'
Write-Host '       3) Выберите профиль: preview (или production) -> Keystore: Set up / Manage -> Download existing keystore.'
Write-Host '       4) Сохраните файл .jks и пароль/alias (из вывода credentials) в безопасный менеджер паролей.'

if ($EasInteractive) {
  New-Item -ItemType Directory -Path $destDir -Force | Out-Null
  Push-Location $destDir
  try {
    npx --yes eas-cli credentials -p android
  } finally {
    Pop-Location
  }
}
