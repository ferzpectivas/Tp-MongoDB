// Cliente HTTP de MongoAprende.
// Todas las páginas usan estas funciones para hablar con /api.

const BASE = '/api';

/** ID de sesión para que la consola recuerde la base actual. */
export function idSesion() {
  let id = sessionStorage.getItem('mongoaprende:sesion');
  if (!id) {
    id = crypto.randomUUID
      ? crypto.randomUUID()
      : 's-' + Date.now() + '-' + Math.random().toString(16).slice(2);
    sessionStorage.setItem('mongoaprende:sesion', id);
  }
  return id;
}

async function pedir(ruta, opciones = {}) {
  const headers = { ...(opciones.headers || {}) };
  if (opciones.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  let respuesta;
  try {
    respuesta = await fetch(BASE + ruta, { ...opciones, headers });
  } catch (error) {
    throw new Error('No se pudo conectar con el servidor de MongoAprende.');
  }

  let datos = null;
  try {
    datos = await respuesta.json();
  } catch {
    datos = null;
  }

  if (!datos) {
    throw new Error(`El servidor respondió con un formato inesperado (${respuesta.status}).`);
  }

  return datos;
}

export const api = {
  estado: () => pedir('/estado'),

  preguntas: () => pedir('/preguntas'),
  quiz: () => pedir('/quiz'),
  ejemplos: () => pedir('/consola/ejemplos'),

  sesion: () =>
    pedir('/consola/sesion', { headers: { 'X-Sesion': idSesion() } }),

  consola: (linea, confirmar = false) =>
    pedir('/consola', {
      method: 'POST',
      headers: { 'X-Sesion': idSesion() },
      body: JSON.stringify({ linea, confirmar }),
    }),

  duplicarId: () =>
    pedir('/demo/duplicar-id', { method: 'POST', body: '{}' }),

  servidorGuia: () => pedir('/servidor/guia'),

  servidorSimular: (linea) =>
    pedir('/servidor/simular', {
      method: 'POST',
      body: JSON.stringify({ linea }),
    }),

  esquema: () => pedir('/esquema'),
  meta: () => pedir('/consultas/meta'),

  ejecutarConsulta: (payload) =>
    pedir('/consultas/ejecutar', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  archivoSemillas: () => pedir('/semillas/archivo'),

  recargarSemillas: () =>
    pedir('/semillas/recargar', {
      method: 'POST',
      body: JSON.stringify({ confirmar: true }),
    }),

  colecciones: () => pedir('/colecciones'),
};
