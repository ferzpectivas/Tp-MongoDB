'use strict';

// Contenido de la terminal didáctica del servidor.
// Es una simulación: no inicia ni detiene procesos reales.

const MODO = 'simulacion';

const TITULO = 'Terminal del servidor MongoDB';

const DESCRIPCION =
  'Simulá el arranque de mongod, mirá qué mensajes aparecen y aprendé a conectar la app. ' +
  'Esta terminal no inicia ni detiene procesos.';

const ADVERTENCIA =
  'Modo simulación: esta terminal no enciende ni apaga MongoDB. ' +
  'Solo reproduce la salida y te guía para conectarte de verdad.';

const COMANDOS = [
  {
    comando: 'mongod',
    descripcion: 'Reproduce el arranque de MongoDB y explica el resultado.',
  },
  {
    comando: 'status',
    descripcion: 'Muestra el estado real de la conexión de la app.',
  },
  {
    comando: 'connect',
    descripcion: 'Vuelve a consultar la conexión real.',
  },
  {
    comando: 'version',
    descripcion: 'Muestra la versión real o la de referencia.',
  },
  {
    comando: 'dbpath',
    descripcion: 'Muestra la carpeta de datos del proyecto.',
  },
  {
    comando: 'help',
    descripcion: 'Muestra esta ayuda.',
  },
  {
    comando: 'clear',
    descripcion: 'Limpia la pantalla.',
  },
];

const PASOS = [
  {
    titulo: 'Abrí una terminal del sistema',
    detalle: 'En la carpeta del proyecto.',
  },
  {
    titulo: 'Levantá MongoDB',
    detalle: 'npm run up',
  },
  {
    titulo: 'Volvé a esta página',
    detalle: 'Ejecutá connect o recargá.',
  },
  {
    titulo: 'Usá MongoDB desde la web',
    detalle: 'Consola → use miTienda',
  },
];

const ALTERNATIVAS = [
  {
    nombre: 'Docker',
    comando: 'docker compose up -d mongo',
    nota: 'No requiere instalar MongoDB en el sistema.',
  },
  {
    nombre: 'MongoDB local',
    comando: 'npm run db',
    nota: 'Usa la carpeta data/ del proyecto.',
  },
  {
    nombre: 'Atlas',
    comando: 'MONGODB_URI=mongodb+srv://…',
    nota: 'Editá .env y reiniciá la web.',
  },
];

module.exports = {
  MODO,
  TITULO,
  DESCRIPCION,
  ADVERTENCIA,
  COMANDOS,
  PASOS,
  ALTERNATIVAS,
};
