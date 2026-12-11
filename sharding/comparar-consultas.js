const ventas = db.getSiblingDB("farmabajio").ventas;

function medirConsulta(filtro) {
  const resultado = ventas.find(filtro).explain("executionStats");
  const shards = resultado.queryPlanner.winningPlan.shards.map(
    shard => shard.shardName
  );

  printjson({
    filtro,
    ventasEncontradas: resultado.executionStats.nReturned,
    cantidadDeShards: shards.length,
    shardsConsultados: shards
  });
}

medirConsulta({ folio: 12345 });
medirConsulta({ sucursal: "Aguascalientes" });
