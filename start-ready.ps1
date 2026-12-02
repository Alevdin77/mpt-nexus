$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$runDirectory = Join-Path $projectRoot '.run'
$logDirectory = Join-Path $runDirectory 'logs'
$null = Get-Command java -ErrorAction Stop
$null = Get-Command node -ErrorAction Stop
$ports = @(5173,8761,8888,8080,8081,8082,8083,8084)
$occupied = @(Get-NetTCPConnection -State Listen -ErrorAction SilentlyContinue | Where-Object { $_.LocalPort -in $ports })
if ($occupied.Count) { throw "Порты заняты: $(($occupied.LocalPort | Sort-Object -Unique) -join ', '). Сначала остановите соответствующую копию проекта." }
$services = @(
    @{Name='discovery-server';Delay=5},
    @{Name='config-server';Delay=5},
    @{Name='user-service';Delay=1},
    @{Name='schedule-service';Delay=1},
    @{Name='queue-service';Delay=1},
    @{Name='analytics-service';Delay=1},
    @{Name='api-gateway';Delay=1}
)
foreach ($service in $services) {
    $jarPath = Join-Path $projectRoot "$($service.Name)/target/$($service.Name)-1.0.0.jar"
    if (-not (Test-Path -LiteralPath $jarPath)) { throw "Не найдена сборка: $jarPath. Используйте start-demo.ps1." }
}
if (-not (Test-Path -LiteralPath (Join-Path $projectRoot 'frontend/dist/index.html'))) { throw 'Нет сборки frontend/dist.' }
New-Item -ItemType Directory -Force -Path $runDirectory,$logDirectory | Out-Null
$started = @()
try {
    foreach ($service in $services) {
        $jarPath = Join-Path $projectRoot "$($service.Name)/target/$($service.Name)-1.0.0.jar"
        $arguments = @('-jar',('"{0}"' -f $jarPath),'--eureka.instance.ip-address=127.0.0.1')
        $process = Start-Process -FilePath 'java' -ArgumentList $arguments -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDirectory "$($service.Name).log") -RedirectStandardError (Join-Path $logDirectory "$($service.Name).error.log")
        $started += $process.Id
        $process.Id | Set-Content -LiteralPath (Join-Path $runDirectory "$($service.Name).pid")
        Write-Host "Запущен $($service.Name)"
        Start-Sleep -Seconds $service.Delay
    }
    $serverPath = Join-Path $projectRoot 'tools/serve-frontend.mjs'
    $frontend = Start-Process -FilePath 'node' -ArgumentList @(('"{0}"' -f $serverPath)) -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDirectory 'frontend.log') -RedirectStandardError (Join-Path $logDirectory 'frontend.error.log')
    $started += $frontend.Id
    $frontend.Id | Set-Content -LiteralPath (Join-Path $runDirectory 'frontend.pid')
    Write-Host 'Ожидание регистрации сервисов в Eureka...'
    $ready = $false
    for ($attempt=0; $attempt -lt 60; $attempt++) {
        try {
            $status = Invoke-RestMethod -Uri 'http://127.0.0.1:8080/api/system/status' -TimeoutSec 3
            if (@($status.services | Where-Object online).Count -eq 4) {
                $null = Invoke-RestMethod -Uri 'http://127.0.0.1:8080/api/users' -TimeoutSec 3
                $ready = $true
                break
            }
        } catch { }
        Start-Sleep -Seconds 2
    }
    if ($ready) { Write-Host 'MPT NEXUS готов: http://localhost:5173' }
    else { Write-Warning 'Сервисы ещё не готовы. Посмотрите .run/logs. Процессы оставлены для диагностики.' }
    Write-Host 'Остановка этой копии: .\stop-demo.ps1'
} catch {
    foreach ($startedId in $started) { Stop-Process -Id $startedId -Force -ErrorAction SilentlyContinue }
    throw
}
