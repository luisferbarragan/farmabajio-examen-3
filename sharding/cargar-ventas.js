const base = db.getSiblingDB("farmabajio");
const admin = db.getSiblingDB("admin");
const catalogo = db.getSiblingDB("config").collections;
const nombreColeccion = "farmabajio.ventas";

let configuracion = catalogo.findOne({ _id: nombreColeccion });

if (!configuracion) {
  const resultado = admin.runCommand({
    shardCollection: nombreColeccion,
    key: { folio: "hashed" }
  });
  if (resultado.ok !== 1) throw new Error(JSON.stringify(resultado));
  configuracion = catalogo.findOne({ _id: nombreColeccion });
}

if (configuracion?.key?.folio !== "hashed" || Object.keys(configuracion.key).length !== 1) {
  throw new Error("La colección debe usar únicamente folio como clave hash.");
}

const sucursales = ["Aguascalientes", "Zacatecas", "Jalisco"];

for (let inicio = 1; inicio <= 50000; inicio += 1000) {
  const operaciones = [];

  for (let folio = inicio; folio < inicio + 1000; folio++) {
    operaciones.push({
      updateOne: {
        filter: { _id: folio, folio: folio },
        update: {
          $setOnInsert: {
            sucursal: sucursales[(folio - 1) % sucursales.length],
            fecha: new Date(Date.UTC(2026, 11, 1, 0, folio - 1)),
            cliente: "CLI-" + (((folio - 1) % 2000) + 1),
            total: 50 + (folio % 1950)
          }
        },
        upsert: true
      }
    });
  }

  base.ventas.bulkWrite(operaciones, { ordered: false });
}

const distribucion = admin.aggregate([
  { $shardedDataDistribution: {} },
  { $match: { ns: nombreColeccion } }
]).toArray();

printjson({
  coleccion: nombreColeccion,
  claveDeDistribucion: configuracion.key,
  totalVentas: base.ventas.countDocuments({}),
  ventasPorShard: distribucion[0].shards.map(shard => ({
    shard: shard.shardName,
    ventas: shard.numOwnedDocuments
  }))
});
