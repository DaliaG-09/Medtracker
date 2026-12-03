// Datos iniciales de Dalia, tomados de su récord académico (2/12/2026)
// y de su plan personal de cursos. Se usan solo la primera vez que se abre
// la app; después todo se guarda en el navegador y se edita desde la app.

const DATOS_INICIALES = {
  version: 1,
  nombre: "Dalia",
  base: {
    // Promedio ponderado oficial y créditos aprobados según el récord.
    promedio: 14.99,
    creditos: 155,
  },
  totalCreditos: 298, // 290 obligatorios + 8 electivos (Plan Medicina Humana 2025)
  meta: 15.5,
  cicloActual: "2026-2",
  ciclos: [
    { id: "2026-2", nombre: "2026-2" },
    { id: "verano-2027", nombre: "Verano 2027" },
    { id: "2027-1", nombre: "2027-1" },
    { id: "2027-2", nombre: "2027-2" },
    { id: "2028-1", nombre: "2028-1" },
    { id: "2028-2", nombre: "2028-2" },
    { id: "2029", nombre: "2029 · Internado" },
  ],
  cursos: [
    { id: "815204", nombre: "Medicina Interna I", creditos: 10, ciclo: "2026-2" },
    { id: "815212", nombre: "Tesis I", creditos: 2, ciclo: "2026-2" },
    { id: "812812", nombre: "Informática Biomédica", creditos: 2, ciclo: "2026-2" },
    { id: "815220", nombre: "Gerencia en Salud", creditos: 2, ciclo: "2026-2" },

    { id: "815208", nombre: "Medicina Interna II", creditos: 10, ciclo: "verano-2027" },

    { id: "001053", nombre: "Terapéutica", creditos: 2, ciclo: "2027-1" },
    { id: "815361", nombre: "Simulación Clínica Integrada", creditos: 3, ciclo: "2027-1" },
    { id: "815211", nombre: "Medicina Interna III", creditos: 10, ciclo: "2027-1" },
    { id: "001061", nombre: "Medicina Legal", creditos: 2, ciclo: "2027-1" },
    { id: "815218", nombre: "Tesis II", creditos: 2, ciclo: "2027-1" },

    { id: "815362", nombre: "Simulación Quirúrgica", creditos: 2, ciclo: "2027-2" },
    { id: "814113", nombre: "Ecografía", creditos: 2, ciclo: "2027-2" },
    { id: "815214", nombre: "Cuidados Paliativos y Rehabilitación Física", creditos: 2, ciclo: "2027-2" },
    { id: "815213", nombre: "Cirugía", creditos: 11, ciclo: "2027-2" },
    { id: "815215", nombre: "Análisis de Casos I", creditos: 2, ciclo: "2027-2" },

    { id: "815363", nombre: "Simulación Pediátrica", creditos: 2, ciclo: "2028-1" },
    { id: "815364", nombre: "Simulación Gineco-Obstétrica", creditos: 2, ciclo: "2028-1" },
    { id: "815216", nombre: "Pediatría", creditos: 10, ciclo: "2028-1" },
    { id: "815217", nombre: "Ginecología y Obstetricia", creditos: 6, ciclo: "2028-1" },

    { id: "815219", nombre: "Pre-Internado", creditos: 16, ciclo: "2028-2" },
    { id: "815221", nombre: "Análisis de Casos II", creditos: 2, ciclo: "2028-2" },

    { id: "815222", nombre: "Trabajo de Investigación", creditos: 1, ciclo: "2029" },
    { id: "001078", nombre: "Internado en Pediatría", creditos: 10, ciclo: "2029" },
    { id: "001077", nombre: "Internado en Medicina", creditos: 10, ciclo: "2029" },
    { id: "001075", nombre: "Internado en Cirugía", creditos: 10, ciclo: "2029" },
    { id: "001076", nombre: "Internado en Ginecología y Obstetricia", creditos: 10, ciclo: "2029" },
  ].map((c) => ({ ...c, notaFinal: null, objetivo: null, evaluaciones: [] })),
};
