const base = db.getSiblingDB("farmabajio");

const validador = {
  $jsonSchema: {
    bsonType: "object",
    required: ["pacienteId", "medicamentos"],
    properties: {
      pacienteId: { bsonType: "string", minLength: 1 },
      medicamentos: { bsonType: "array", minItems: 1 }
    }
  }
};

if (!base.getCollectionNames().includes("recetas")) {
  base.createCollection("recetas", {
    validator: validador,
    validationAction: "error"
  });
}

const pruebas = [
  {
    caso: "Sin paciente",
    receta: { medicamentos: [{ medicamentoId: "FAR-101", dosis: "Dosis de prueba" }] }
  },
  {
    caso: "Sin medicamentos",
    receta: { pacienteId: "PAC-001", medicamentos: [] }
  }
];

for (const prueba of pruebas) {
  try {
    base.recetas.insertOne(prueba.receta);
  } catch (error) {
    if (error.code !== 121) throw error;
    print(`${prueba.caso} - ${error.message}`);
    continue;
  }

  throw new Error(`MongoDB aceptó la receta inválida: ${prueba.caso}`);
}
