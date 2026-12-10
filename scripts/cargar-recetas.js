const recetas = db.getSiblingDB("farmabajio").recetas;
const sucursales = ["Aguascalientes", "Zacatecas", "Jalisco"];
const totalRecetas = 10000;
const tamanoLote = 1000;

for (let inicio = 0; inicio < totalRecetas; inicio += tamanoLote) {
  const operaciones = [];

  for (let i = inicio; i < inicio + tamanoLote; i++) {
    operaciones.push({
      updateOne: {
        filter: { _id: "REC-PRUEBA-" + (i + 1) },
        update: {
          $setOnInsert: {
            pacienteId: "PAC-" + String((i % 1000) + 1).padStart(3, "0"),
            medicoId: "MED-" + ((i % 20) + 1),
            fecha: new Date(Date.UTC(2026, 11, 1, 0, i)),
            sucursal: sucursales[i % sucursales.length],
            medicamentos: [
              { medicamentoId: "FAR-101", dosis: "Dosis de prueba" }
            ]
          }
        },
        upsert: true
      }
    });
  }

  recetas.bulkWrite(operaciones);
}

print("Recetas de prueba: " + recetas.countDocuments({ _id: /^REC-PRUEBA-/ }));
print("Recetas de PAC-001: " + recetas.countDocuments({ pacienteId: "PAC-001" }));
