$archivo = Join-Path $PSScriptRoot 'compose.yaml'
$servidores = [ordered]@{
    configsvr = 'farmaCfg'
    shard1    = 'farmaShard1'
    shard2    = 'farmaShard2'
}

docker compose -f $archivo up -d --wait configsvr shard1 shard2
if ($LASTEXITCODE -ne 0) { throw 'Falló el arranque de los servidores.' }

foreach ($servicio in $servidores.Keys) {
    $nombre = $servidores[$servicio]
    $opcionConfig = ''
    if ($servicio -eq 'configsvr') { $opcionConfig = ', configsvr: true' }

    $iniciar = @"
try {
  rs.status();
} catch (error) {
  if (error.code !== 94) throw error;
  const inicio = rs.initiate({
    _id: '$nombre'$opcionConfig,
    members: [{ _id: 0, host: '${servicio}:27017' }]
  });
  if (inicio.ok !== 1) throw new Error(JSON.stringify(inicio));
}
for (let intento = 0; intento < 30; intento++) {
  if (db.hello().isWritablePrimary) break;
  sleep(1000);
}
if (!db.hello().isWritablePrimary) throw new Error('No se eligió primario');
"@

    docker compose -f $archivo exec -T $servicio mongosh --quiet --eval $iniciar
    if ($LASTEXITCODE -ne 0) { throw "Falló la configuración de $servicio." }
}

docker compose -f $archivo up -d --wait mongos
if ($LASTEXITCODE -ne 0) { throw 'Falló el arranque de mongos.' }

$registrar = @"
const admin = db.getSiblingDB('admin');
const listado = admin.runCommand({ listShards: 1 }); if (listado.ok !== 1) throw new Error(JSON.stringify(listado)); const registrados = listado.shards;
for (const conexion of ['farmaShard1/shard1:27017', 'farmaShard2/shard2:27017']) {
  if (!registrados.some(shard => shard.host === conexion)) {
    const alta = admin.runCommand({ addShard: conexion }); if (alta.ok !== 1) throw new Error(JSON.stringify(alta));
  }
}
"@

docker compose -f $archivo exec -T mongos mongosh --quiet --eval $registrar
if ($LASTEXITCODE -ne 0) { throw 'Falló el registro de los shards.' }


