<#
.SYNOPSIS
    Khoi chay toan bo he thong LTW3 (MySQL XAMPP + 3 Spring Boot service + Admin UI).
.EXAMPLE
    powershell -ExecutionPolicy Bypass -File .\scripts\start-all.ps1
#>
$ErrorActionPreference = "Stop"
$RepoRoot = Split-Path -Parent $PSScriptRoot

function Find-MavenCmd {
    $inPath = Get-Command mvn -ErrorAction SilentlyContinue
    if ($inPath) { return $inPath.Source }
    $wrapper = Get-ChildItem -Path "$env:USERPROFILE\.m2\wrapper\dists" -Recurse -Filter "mvn.cmd" -ErrorAction SilentlyContinue |
        Select-Object -First 1 -ExpandProperty FullName
    if ($wrapper) { return $wrapper }
    throw "Khong tim thay Maven (mvn). Hay cai Maven hoac them vao PATH."
}

function Test-PortListening([int]$Port) {
    return [bool](Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue)
}

Write-Host "=== 1. Kiem tra MySQL (port 3306) ===" -ForegroundColor Cyan
if (Test-PortListening 3306) {
    Write-Host "  [OK] MySQL dang chay o port 3306" -ForegroundColor Green
} elseif (Test-Path "C:\xampp\mysql\bin\mysqld.exe") {
    Write-Host "  [START] Dang bat XAMPP MySQL..." -ForegroundColor Yellow
    Start-Process -FilePath "C:\xampp\mysql\bin\mysqld.exe" -ArgumentList '--defaults-file="C:\xampp\mysql\bin\my.ini"', "--standalone" -WindowStyle Minimized
    Start-Sleep -Seconds 3
} else {
    Write-Warning "Chua thay MySQL chay o 3306. Hay bat MySQL trong XAMPP/MySQL Server truoc."
}

$mvn = Find-MavenCmd
Write-Host "=== 2. Dung Maven tai: $mvn ===" -ForegroundColor Cyan

$services = @(
    @{ Name = "auth-user-service"; Port = 8081; Module = "services/auth-user-service" },
    @{ Name = "classroom-learning-service"; Port = 8082; Module = "services/classroom-learning-service" },
    @{ Name = "exam-service"; Port = 8083; Module = "services/exam-service" }
)

foreach ($svc in $services) {
    if (Test-PortListening $svc.Port) {
        Write-Host "  [OK] $($svc.Name) da chay san o port $($svc.Port)" -ForegroundColor Green
        continue
    }
    Write-Host "  [START] Mo cua so chay $($svc.Name) (port $($svc.Port))..." -ForegroundColor Yellow
    $cmd = "Set-Location '$RepoRoot'; & '$mvn' -o -pl $($svc.Module) spring-boot:run"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $cmd
}

Write-Host "=== 3. Kiem tra Giao dien Quan tri React + Vite (port 3000) ===" -ForegroundColor Cyan
if (Test-PortListening 3000) {
    Write-Host "  [OK] Admin UI da chay san tai http://localhost:3000" -ForegroundColor Green
} else {
    Write-Host "  [START] Mo cua so chay Admin UI (npm run dev) tai http://localhost:3000..." -ForegroundColor Yellow
    $uiCmd = "Set-Location '$RepoRoot\frontend\admin'; npm run dev"
    Start-Process powershell -ArgumentList "-NoExit", "-Command", $uiCmd
}

Write-Host ""
Write-Host "Hoan tat! Cho 5-10 giay de 3 Spring Boot service khoi dong xong roi truy cap:" -ForegroundColor Green
Write-Host "  - Giao dien quan tri: http://localhost:3000 (tai khoan: admin / password)" -ForegroundColor White
Write-Host "  - Chay test E2E:      powershell -ExecutionPolicy Bypass -File .\tests\test-api.ps1" -ForegroundColor White
