$base = "http://localhost:5000/api"
$login = @{ identifier = "officer@kisansync.demo"; password = "Officer@12345" } | ConvertTo-Json
$r = Invoke-RestMethod -Uri "$base/auth/officer/login" -Method Post -ContentType "application/json" -Body $login
Write-Host "Logged in as role:" $r.user.role
$h = @{ Authorization = "Bearer $($r.token)" }

$c = Invoke-RestMethod -Uri "$base/officer/centres" -Headers $h
Write-Host "Assigned centres:" ($c.centres | ForEach-Object { $_.name })
$id = $c.centres[0].id

$d = Invoke-RestMethod -Uri "$base/officer/dashboard?centreId=$id" -Headers $h
Write-Host "Dashboard cards:"; $d.cards | ConvertTo-Json

$q = Invoke-RestMethod -Uri "$base/officer/queue?centreId=$id" -Headers $h
Write-Host "Queue entries:" $q.entries.Count