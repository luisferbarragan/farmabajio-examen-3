const recetas = db.getSiblingDB("farmabajio").recetas;

if (recetas.getIndexes().some(indice => indice.name === "pacienteId_1")) {
  throw new Error("El índice ya existe. Ejecuta esta comparación en un entorno de prueba nuevo.");
}

function medirBusqueda(momento) {
  const resultado = recetas.find({ pacienteId: "PAC-001" }).explain("executionStats");
  const plan = resultado.queryPlanner.winningPlan;
  const stats = resultado.executionStats;

  printjson({
    momento,
    plan: plan.queryPlan ?? plan,
    recetasEncontradas: stats.nReturned,
    documentosExaminados: stats.totalDocsExamined,
    clavesDeIndiceExaminadas: stats.totalKeysExamined,
    tiempoMs: stats.executionTimeMillis
  });
}

medirBusqueda("Antes del índice");
recetas.createIndex({ pacienteId: 1 });
medirBusqueda("Después del índice");
