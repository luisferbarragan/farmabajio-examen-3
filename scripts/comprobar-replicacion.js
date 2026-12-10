const nodo = db.hello();

printjson({
  nodo: nodo.me,
  esSecundario: nodo.secondary,
  recetas: db.recetas.find(
    { _id: { $in: ["REC-REPL-01", "REC-REPL-02"] } },
    { _id: 1, pacienteId: 1, sucursal: 1 }
  ).sort({ _id: 1 }).toArray()
});
