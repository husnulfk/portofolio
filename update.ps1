$ErrorActionPreference = "Stop"

$RootDir = "D:\migrasi\portofolio"
$RepoUrl = "https://github.com/husnulfk/portofolio.git"
$Branch  = "main" # Ubah ke "master" jika branch utama di GitHub adalah master

if (-not (Test-Path "$RootDir\.git")) {
    Write-Host "1. Folder belum ada, melakukan git clone..." -ForegroundColor Cyan
    git clone -b $Branch $RepoUrl $RootDir
    if ($LASTEXITCODE -ne 0) { throw "Git clone gagal." }
    Set-Location $RootDir
} else {
    Write-Host "1. Menarik update terbaru dari Git ($Branch)..." -ForegroundColor Cyan
    Set-Location $RootDir
    git pull origin $Branch
    if ($LASTEXITCODE -ne 0) { throw "Git pull gagal." }
}

Write-Host "2. Install dependencies..." -ForegroundColor Cyan
npm install
if ($LASTEXITCODE -ne 0) { throw "npm install gagal." }

Write-Host "3. Build frontend..." -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { throw "npm run build gagal." }

Write-Host "Selesai! Build terbaru sudah aktif di $RootDir\dist" -ForegroundColor Green