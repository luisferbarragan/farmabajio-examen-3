# FarmaBajío | Examen Parcial 3

Práctica de Ingeniería de Datos I con MongoDB 8.0. Requiere Docker Desktop en ejecución, Docker Compose y PowerShell. Ejecuta los comandos desde la raíz del repositorio.

## Recetas, índice y replicación

Levanta los nodos y abre MongoDB:

```powershell
docker compose up -d
docker compose exec mongo1 mongosh
```

En `mongosh`, inicializa el replica set una sola vez. Ejecuta `rs.status()` para comprobar que hay un primario y dos secundarios, y luego escribe `exit`.

```javascript
rs.initiate({
  _id: "farmaRS",
  members: [
    { _id: 0, host: "mongo1:27017" },
    { _id: 1, host: "mongo2:27017" },
    { _id: 2, host: "mongo3:27017" }
  ]
})
```

Desde PowerShell, ejecuta los scripts en este orden. La comparación del índice se realiza por primera vez con la colección sin el índice `pacienteId_1`.

```powershell
$uri = 'mongodb://mongo1:27017,mongo2:27017,mongo3:27017/farmabajio?replicaSet=farmaRS'

foreach ($script in @('validar-recetas.js', 'cargar-recetas.js', 'comparar-indice.js')) {
    docker compose cp ".\scripts\$script" "mongo1:/tmp/$script"
    docker compose exec -T mongo1 mongosh $uri --quiet --file "/tmp/$script"
}
```

Para comprobar la réplica, abre `mongosh` en el primario con `docker compose exec mongo1 mongosh $uri`. Inserta las recetas de prueba y escribe `exit`:

```javascript
db.recetas.insertMany([
  { _id: "REC-REPL-01", pacienteId: "PAC-001", medicoId: "MED-1", fecha: new Date(), sucursal: "Aguascalientes", medicamentos: [{ medicamentoId: "FAR-101", dosis: "Dosis de prueba" }] },
  { _id: "REC-REPL-02", pacienteId: "PAC-002", medicoId: "MED-2", fecha: new Date(), sucursal: "Zacatecas", medicamentos: [{ medicamentoId: "FAR-205", dosis: "Dosis de prueba" }] }
])
```

Con `mongo1` como primario y `mongo2` como secundario, ejecuta:

```powershell
docker compose cp .\scripts\comprobar-replicacion.js mongo2:/tmp/comprobar-replicacion.js
docker compose exec -T mongo2 mongosh 'mongodb://mongo2:27017/farmabajio?directConnection=true&readPreference=secondary' --quiet --file /tmp/comprobar-replicacion.js

& .\scripts\probar-eleccion.ps1
docker compose start mongo1
docker compose exec -T mongo2 mongosh --quiet --eval 'rs.status().members.map(m => [m.name, m.stateStr])'
```

## Sharding

Inicia el clúster, comprueba que reconoce los dos shards y ejecuta la carga de 50,000 ventas seguida de la comparación de consultas:

```powershell
& .\sharding\iniciar.ps1
docker compose -f .\sharding\compose.yaml exec -T mongos mongosh --quiet --eval 'db.adminCommand({listShards:1})'

foreach ($script in @('cargar-ventas.js', 'comparar-consultas.js')) {
    docker compose -f .\sharding\compose.yaml cp ".\sharding\$script" "mongos:/tmp/$script"
    docker compose -f .\sharding\compose.yaml exec -T mongos mongosh 'mongodb://localhost:27017/farmabajio' --quiet --file "/tmp/$script"
}
```
