$ErrorActionPreference = 'Stop'
$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$runDirectory = Join-Path $projectRoot '.run'
$logDirectory = Join-Path $runDirectory 'logs'

New-Item -ItemType Directory -Force -Path $runDirectory, $logDirectory | Out-Null
Set-Location $projectRoot

Write-Host 'Сборка Spring Cloud модулей...'
& (Join-Path $projectRoot 'mvnw.cmd') -q -DskipTests package
if ($LASTEXITCODE -ne 0) { throw 'Сборка backend завершилась с ошибкой.' }

$services = @(
    @{ Name = 'discovery-server'; Jar = 'discovery-server/target/discovery-server-1.0.0.jar'; Delay = 5 },
    @{ Name = 'config-server'; Jar = 'config-server/target/config-server-1.0.0.jar'; Delay = 5 },
    @{ Name = 'user-service'; Jar = 'user-service/target/user-service-1.0.0.jar'; Delay = 1 },
    @{ Name = 'schedule-service'; Jar = 'schedule-service/target/schedule-service-1.0.0.jar'; Delay = 1 },
    @{ Name = 'queue-service'; Jar = 'queue-service/target/queue-service-1.0.0.jar'; Delay = 1 },
    @{ Name = 'analytics-service'; Jar = 'analytics-service/target/analytics-service-1.0.0.jar'; Delay = 1 },
    @{ Name = 'api-gateway'; Jar = 'api-gateway/target/api-gateway-1.0.0.jar'; Delay = 4 }
)

foreach ($service in $services) {
    $jarPath = Join-Path $projectRoot $service.Jar
    $stdoutPath = Join-Path $logDirectory "$($service.Name).log"
    $stderrPath = Join-Path $logDirectory "$($service.Name).error.log"
    $process = Start-Process -FilePath 'java' -ArgumentList @('-jar', $jarPath) -WorkingDirectory $projectRoot -WindowStyle Hidden -PassThru -RedirectStandardOutput $stdoutPath -RedirectStandardError $stderrPath
    Set-Content -Path (Join-Path $runDirectory "$($service.Name).pid") -Value $process.Id
    Write-Host "Запущен $($service.Name) (PID $($process.Id))"
    Start-Sleep -Seconds $service.Delay
}

$frontendDirectory = Join-Path $projectRoot 'frontend'
if (-not (Test-Path (Join-Path $frontendDirectory 'node_modules'))) {
    Push-Location $frontendDirectory
    npm install
    Pop-Location
}
$frontend = Start-Process -FilePath 'npm.cmd' -ArgumentList @('run', 'dev', '--', '--host', '127.0.0.1') -WorkingDirectory $frontendDirectory -WindowStyle Hidden -PassThru -RedirectStandardOutput (Join-Path $logDirectory 'frontend.log') -RedirectStandardError (Join-Path $logDirectory 'frontend.error.log')
Set-Content -Path (Join-Path $runDirectory 'frontend.pid') -Value $frontend.Id

Write-Host ''
Write-Host 'MPT NEXUS запускается:'
Write-Host '  Интерфейс: http://localhost:5173'
Write-Host '  API Gateway: http://localhost:8080'
Write-Host '  Eureka: http://localhost:8761'
Write-Host 'Для остановки выполните: .\stop-demo.ps1'

