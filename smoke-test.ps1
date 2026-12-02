$ErrorActionPreference = 'Stop'
$baseUrl = 'http://127.0.0.1:8080'

function Request([string]$path, [string]$method = 'GET', $body = $null) {
    $options = @{ Uri = "$baseUrl$path"; Method = $method; TimeoutSec = 10 }
    if ($null -ne $body) {
        $options.ContentType = 'application/json; charset=utf-8'
        $options.Body = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Compress))
    }
    return Invoke-RestMethod @options
}

function Wait-Gateway {
    for ($attempt = 1; $attempt -le 40; $attempt++) {
        try { $null = Request '/api/users'; return }
        catch { Start-Sleep -Seconds 2 }
    }
    throw 'API Gateway не начал маршрутизировать запросы.'
}

Wait-Gateway
$userId = $null
$lessonId = $null
$queueId = $null
try {
    $email = 'smoke-' + [guid]::NewGuid().ToString('N').Substring(0, 10) + '@mpt.test'
    $user = Request '/api/users' 'POST' @{ name = 'Тестовый Студент'; email = $email; password = 'smoke1234'; role = 'Студент'; groupName = 'ИС' }
    $userId = $user.id
    if (-not $userId) { throw 'User Service не вернул id.' }
    $userRead = Request "/api/users/$userId"
    if ($userRead.email -ne $email) { throw 'GET пользователя вернул неверные данные.' }
    if ($userRead.PSObject.Properties.Name -contains 'password') { throw 'Пароль оказался в ответе API.' }

    $date = (Get-Date).AddDays(1).ToString('yyyy-MM-dd')
    $lesson = Request '/api/schedule' 'POST' @{ subject = 'Численные методы'; teacher = 'Елена Викторовна'; groupName = 'ИС'; room = 'Т-101'; date = $date; startTime = '09:00'; endTime = '10:30' }
    $lessonId = $lesson.id
    $updated = Request "/api/schedule/$lessonId" 'PUT' @{ subject = 'Численные методы'; teacher = 'Елена Викторовна'; groupName = 'ИС'; room = 'Т-102'; date = $date; startTime = '09:00'; endTime = '10:30' }
    if ($updated.room -ne 'Т-102') { throw 'PUT расписания не сохранил изменения.' }

    $queue = Request '/api/queue' 'POST' @{ subject = 'Проверка MVP'; teacherId = 3; room = 'Т-102' }
    $queueId = $queue.id
    $joined = $null
    for ($attempt = 1; $attempt -le 12 -and $null -eq $joined; $attempt++) {
        try { $joined = Request "/api/queue/$queueId/join?studentId=$userId" 'POST' }
        catch { if ($attempt -eq 12) { throw }; Start-Sleep -Seconds 2 }
    }
    if (@($joined.entries | Where-Object status -eq 'WAITING').Count -ne 1) { throw 'Join не добавил студента.' }
    $estimate = Request "/api/queue/$queueId/estimate"
    if ($estimate.fallback -or $null -eq $estimate.estimatedTime) { throw 'Analytics не вернул прогноз.' }
    $called = Request "/api/queue/$queueId/next" 'POST'
    if (@($called.entries | Where-Object status -eq 'CALLED').Count -ne 1) { throw 'Next не вызвал студента.' }
    $done = Request "/api/queue/$queueId/complete" 'POST'
    if (@($done.entries | Where-Object status -eq 'DONE').Count -ne 1) { throw 'Complete не завершил вызов.' }
    $status = Request '/api/system/status'
    if (@($status.services | Where-Object online).Count -lt 4) { throw 'Не все бизнес-сервисы зарегистрированы в Eureka.' }
    Write-Host 'MPT NEXUS: основной сценарий успешно пройден через API Gateway.'
    Write-Host 'User -> Schedule -> Queue join -> Analytics -> Next -> Complete: OK'
    Write-Host "Сервисов UP: $(@($status.services | Where-Object online).Count)"
}
finally {
    if ($queueId) { try { $null = Request "/api/queue/$queueId" 'DELETE' } catch { Write-Warning "Не удалось удалить тестовую очередь $queueId" } }
    if ($lessonId) { try { $null = Request "/api/schedule/$lessonId" 'DELETE' } catch { Write-Warning "Не удалось удалить тестовое занятие $lessonId" } }
    if ($userId) { try { $null = Request "/api/users/$userId" 'DELETE' } catch { Write-Warning "Не удалось удалить тестового пользователя $userId" } }
}
