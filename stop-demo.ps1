$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path
$runDirectory = Join-Path $projectRoot '.run'

if (-not (Test-Path $runDirectory)) {
    Write-Host 'Запущенные процессы MPT NEXUS не найдены.'
    exit 0
}

function Stop-ProcessTree([int]$targetId) {
    $children = Get-CimInstance Win32_Process -Filter "ParentProcessId = $targetId" -ErrorAction SilentlyContinue
    foreach ($child in $children) { Stop-ProcessTree $child.ProcessId }
    Stop-Process -Id $targetId -Force -ErrorAction SilentlyContinue
}

Get-ChildItem -LiteralPath $runDirectory -Filter '*.pid' -File | ForEach-Object {
    $processId = [int](Get-Content -LiteralPath $_.FullName)
    $process = Get-Process -Id $processId -ErrorAction SilentlyContinue
    if ($process) {
        Stop-ProcessTree $processId
        Write-Host "Остановлен процесс $processId"
    }
    Remove-Item -LiteralPath $_.FullName -Force
}
