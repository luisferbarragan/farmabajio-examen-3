$conexion = 'mongodb://localhost:27017/admin?directConnection=true&serverSelectionTimeoutMS=1500'
$consulta = 'print(db.hello().primary)'

$primarioInicial = docker compose exec -T mongo2 mongosh $conexion --quiet --eval $consulta
if ($LASTEXITCODE -ne 0 -or ($primarioInicial | Out-String).Trim() -ne 'mongo1:27017') {
    throw 'No se pudo confirmar que mongo1 sea el primario. Revisa los roles antes de continuar.'
}

Write-Host "Primario inicial: mongo1:27017"
Write-Host "Comando de apagado: docker compose stop mongo1"

$reloj = [System.Diagnostics.Stopwatch]::StartNew()
docker compose stop mongo1
if ($LASTEXITCODE -ne 0) {
    throw 'Docker no pudo detener mongo1.'
}

while ($reloj.Elapsed.TotalSeconds -lt 45) {
    $respuesta = docker compose exec -T mongo2 mongosh $conexion --quiet --eval $consulta
    $nuevoPrimario = ($respuesta | Out-String).Trim()

    if ($LASTEXITCODE -eq 0 -and $nuevoPrimario -in @('mongo2:27017', 'mongo3:27017')) {
        $reloj.Stop()
        Write-Host "Nuevo primario: $nuevoPrimario"
        Write-Host ("Tiempo aproximado: {0:N1} segundos" -f $reloj.Elapsed.TotalSeconds)
        return
    }

    Start-Sleep -Milliseconds 500
}

throw 'No se detectó un nuevo primario dentro del tiempo de observación.'
