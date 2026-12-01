const TESTS = "\\.(int\\.)?test\\.tsx?$|\\.fixtures\\.ts$";
const FRAMEWORKS =
  "node_modules/(next|react|react-dom|drizzle-orm|pg|better-auth|@better-auth)/";

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: "no-circular",
      severity: "error",
      comment:
        "Las dependencias circulares hacen imposible entender un módulo por separado.",
      from: {},
      to: { circular: true },
    },
    {
      name: "domain-is-pure",
      severity: "error",
      comment:
        "El dominio no conoce la aplicación, la infraestructura, la interfaz ni los frameworks.",
      from: { path: "^src/(modules/[^/]+|shared)/domain/", pathNot: TESTS },
      to: {
        path: [
          "^src/modules/[^/]+/(application|infrastructure|ui)/",
          "^src/modules/[^/]+/index\\.ts$",
          "^src/app/",
          "^src/shared/(db|ui|config)/",
          FRAMEWORKS,
        ],
      },
    },
    {
      name: "application-depends-only-on-domain",
      severity: "error",
      comment:
        "Los casos de uso reciben sus adaptadores por parámetro; no los importan.",
      from: { path: "^src/modules/[^/]+/application/", pathNot: TESTS },
      to: {
        path: [
          "^src/modules/[^/]+/(infrastructure|ui)/",
          "^src/modules/[^/]+/index\\.ts$",
          "^src/app/",
          "^src/shared/(db|ui|config)/",
          FRAMEWORKS,
        ],
      },
    },
    {
      name: "no-other-module-internals",
      severity: "error",
      comment:
        "Un módulo usa a otro solo por su index.ts. La única excepción son las claves foráneas entre esquemas.",
      from: {
        path: "^src/modules/([^/]+)/",
        pathNot: [TESTS, "/infrastructure/schema\\.ts$"],
      },
      to: {
        path: "^src/modules/([^/]+)/(domain|application|infrastructure|ui)/",
        pathNot: "^src/modules/$1/",
      },
    },
    {
      name: "app-uses-public-api",
      severity: "error",
      comment:
        "Las rutas usan el index.ts y los componentes de interfaz de cada módulo, nunca su interior.",
      from: { path: "^src/app/" },
      to: { path: "^src/modules/[^/]+/(domain|application|infrastructure)/" },
    },
    {
      name: "core-modules-ignore-languages",
      severity: "error",
      comment:
        "Hábitos y Calendario funcionan igual con o sin el módulo Idiomas.",
      from: { path: "^src/modules/(habits|calendar|identity)/" },
      to: { path: "^src/modules/languages/" },
    },
    {
      name: "shared-does-not-know-modules",
      severity: "error",
      comment:
        "Lo compartido no depende de los módulos, salvo el agregador de esquemas de la base de datos.",
      from: {
        path: "^src/shared/",
        pathNot: [TESTS, "^src/shared/db/(schema|export)\\.ts$"],
      },
      to: { path: "^src/modules/" },
    },
  ],
  options: {
    doNotFollow: { path: "node_modules" },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: "tsconfig.json" },
    enhancedResolveOptions: {
      exportsFields: ["exports"],
      conditionNames: ["import", "require", "node", "default", "types"],
    },
  },
};
