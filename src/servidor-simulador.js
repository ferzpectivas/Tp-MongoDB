'use strict';

// Simulador de la terminal del servidor.
//
// No importa child_process ni ejecuta nada del sistema: solo arma la
// salida didáctica del arranque de mongod y consulta el estado real de
// la conexión para que la interfaz no muestre una conexión falsa.

const path = require('node:path');
const config = require('./config');
const contenido = require('./contenido/servidor-simulador');

class ErrorSimulador extends Error {
  constructor(mensaje, sugerencia = '') {
    super(mensaje);
    this.name = 'ErrorSimulador';
    this.sugerencia = sugerencia;
  }
}

const ALIAS = new Map([
  ['mongod', 'mongod'],
  ['status', 'status'],
  ['estado', 'status'],
  ['connect', 'connect'],
  ['conectar', 'connect'],
  ['version', 'version'],
  ['dbpath', 'dbpath'],
  ['help', 'help'],
  ['ayuda', 'help'],
  ['clear', 'clear'],
  ['limpiar', 'clear'],
]);

function rutaDatos() {
  return path.join(config.RAIZ, 'data');
}

function hostEsperado() {
  try {
    const url = new URL(config.URI);
    return url.host || '127.0.0.1:27017';
  } catch {
    return '127.0.0.1:27017';
  }
}

function puertoEsperado() {
  try {
    const url = new URL(config.URI);
    return url.port || '27017';
  } catch {
    return '27017';
  }
}

function esAtlas() {
  try {
    const url = new URL(config.URI);
    return url.protocol === 'mongodb+srv:' || url.host.includes('.mongodb.net');
  } catch {
    return config.URI.startsWith('mongodb+srv://');
  }
}

function parsearLinea(linea) {
  const texto = String(linea == null ? '' : linea).trim();

  if (!texto) {
    throw new ErrorSimulador(
      'Escribí un comando antes de ejecutar.',
      'Probá con "mongod" o escribí "help" para ver la lista.'
    );
  }

  if (texto.length > 200) {
    throw new ErrorSimulador(
      'El comando es demasiado largo.',
      'Escribí "help" para ver los comandos disponibles.'
    );
  }

  const partes = texto.split(/\s+/);
  const nombre = partes[0].toLowerCase();
  const tipo = ALIAS.get(nombre);

  if (!tipo) {
    throw new ErrorSimulador(
      `No reconozco el comando "${partes[0]}".`,
      'Escribí "help" para ver los comandos disponibles.'
    );
  }

  if (partes.length > 1) {
    const detalle =
      tipo === 'mongod'
        ? 'En esta simulación "mongod" no acepta argumentos.'
        : `El comando "${nombre}" no acepta argumentos.`;
    throw new ErrorSimulador(detalle, 'Escribí el comando solo, sin parámetros.');
  }

  return { tipo, verbo: nombre, texto };
}

function normalizarEntrada(entrada) {
  return typeof entrada === 'string' ? parsearLinea(entrada) : entrada;
}

function formatearEstado(estado) {
  if (!estado || typeof estado !== 'object') {
    return 'No se pudo consultar el estado real de la conexión.';
  }

  const lineas = [`Estado real: ${estado.conectado ? 'CONECTADO' : 'SIN CONEXIÓN'}`];

  if (estado.db) lineas.push(`Base: ${estado.db}`);
  if (estado.host) lineas.push(`Servidor: ${estado.host}`);
  lineas.push(`Tipo: ${estado.atlas ? 'Atlas (nube)' : 'Local'}`);
  if (estado.version) lineas.push(`Versión: ${estado.version}`);
  if (estado.latenciaMs != null) lineas.push(`Latencia: ${estado.latenciaMs} ms`);
  if (!estado.conectado && estado.ayuda) lineas.push(`Ayuda: ${estado.ayuda}`);

  return lineas.join('\n');
}

function ayuda() {
  const comandos = contenido.COMANDOS.map(
    (c) => `  ${c.comando.padEnd(10)} ${c.descripcion}`
  );

  return [
    'Terminal del servidor · MODO SIMULACIÓN',
    'Esta terminal explica y simula el arranque de MongoDB, pero no ejecuta procesos.',
    '',
    'Comandos:',
    ...comandos,
    '',
    'Para levantar MongoDB de verdad:',
    '  npm run up',
    '  npm run db',
    '  docker compose up -d mongo',
    '',
    'Después verificá la conexión con: status',
  ].join('\n');
}

function version(estado) {
  if (estado && estado.version) {
    return `MongoDB real: ${estado.version}`;
  }

  return [
    'MongoDB de referencia para la simulación: 9.0',
    'La versión real aparece cuando hay conexión. Ejecutá "status" para verla.',
  ].join('\n');
}

function logJson(componente, id, ctx, msg, attr = {}) {
  return JSON.stringify({
    t: { $date: new Date().toISOString() },
    s: 'I',
    c: componente,
    id,
    ctx,
    msg,
    attr,
  });
}

function lineasMongod(estado) {
  const conectado = Boolean(estado && estado.conectado);
  const atlas = Boolean(estado && estado.atlas);
  const nube = atlas || esAtlas();
  const host = (estado && estado.host) || hostEsperado();
  const puerto = host.includes(':') ? host.split(':').pop() : puertoEsperado();
  const carpeta = rutaDatos();

  const lineas = [
    { texto: contenido.ADVERTENCIA, clase: 'warn', retrasoMs: 0 },
    { texto: `dbpath: ${carpeta}`, clase: 'info', retrasoMs: 150 },
    { texto: nube ? `servidor: ${host}` : `puerto: ${host}`, clase: 'info', retrasoMs: 150 },
    {
      texto: logJson(
        'CONTROL',
        23285,
        'main',
        "Automatically disabling TLS 1.0, to force-enable TLS 1.0 specify --sslDisabledProtocols 'none'"
      ),
      clase: 'log',
      retrasoMs: 250,
    },
    {
      texto: logJson('STORAGE', 22297, 'initandlisten', 'MongoDB starting', {
        pid: 4242,
        port: Number(puerto) || 27017,
        dbPath: carpeta,
        architecture: '64-bit',
      }),
      clase: 'log',
      retrasoMs: 250,
    },
    {
      texto: logJson('NETWORK', 23016, 'listener', 'Waiting for connections', {
        port: Number(puerto) || 27017,
        ssl: 'off',
      }),
      clase: 'log',
      retrasoMs: 350,
    },
  ];

  if (conectado) {
    lineas.push({
      texto: `[ok] CONECTADO · Hay un MongoDB real en ${host}.`,
      clase: 'ok',
      retrasoMs: 300,
    });
    lineas.push({
      texto: `[ok] La base ${estado.db || config.DB_PRINCIPAL} ya está disponible para la Consola.`,
      clase: 'ok',
      retrasoMs: 150,
    });
    lineas.push({
      texto: `→ Abrí Consola y ejecutá: use ${estado.db || config.DB_PRINCIPAL}`,
      clase: 'info',
      retrasoMs: 100,
    });
    if (atlas) {
      lineas.push({
        texto: '[info] La conexión es Atlas (nube): no hace falta iniciar un mongod local.',
        clase: 'info',
        retrasoMs: 150,
      });
    }
  } else if (atlas || esAtlas()) {
    lineas.push({
      texto:
        '[aviso] La app apunta a Atlas, pero no hay conexión. Revisá .env, la IP permitida y el estado del cluster.',
      clase: 'warn',
      retrasoMs: 300,
    });
    lineas.push({
      texto: '→ No hace falta iniciar un mongod local.',
      clase: 'info',
      retrasoMs: 100,
    });
  } else {
    lineas.push({
      texto: `[aviso] La simulación terminó, pero no hay un MongoDB real escuchando en ${host}.`,
      clase: 'warn',
      retrasoMs: 300,
    });
    lineas.push({ texto: 'Para conectarte de verdad:', clase: 'info', retrasoMs: 100 });
    lineas.push({
      texto: '  1. Abrí una terminal en la carpeta del proyecto.',
      clase: 'info',
      retrasoMs: 80,
    });
    lineas.push({
      texto: '  2. Ejecutá: npm run up   (o npm run db + npm start)',
      clase: 'comando',
      retrasoMs: 80,
    });
    lineas.push({
      texto: '  3. Volvé a esta página y ejecutá: connect',
      clase: 'info',
      retrasoMs: 80,
    });
    lineas.push({
      texto: 'Si no tenés MongoDB: docker compose up -d mongo, o usá Atlas.',
      clase: 'tenue',
      retrasoMs: 80,
    });
  }

  return lineas;
}

function construirRespuesta(entrada, { estado = null } = {}) {
  const ast = normalizarEntrada(entrada);
  const base = {
    modo: contenido.MODO,
    simulado: true,
    comando: ast.texto,
    tipo: ast.tipo,
    estadoReal: estado || null,
  };

  switch (ast.tipo) {
    case 'mongod':
      return { ...base, lineas: lineasMongod(estado) };

    case 'status':
      return { ...base, texto: formatearEstado(estado) };

    case 'connect':
      return {
        ...base,
        texto: `Revisando la conexión real...\n\n${formatearEstado(estado)}`,
      };

    case 'version':
      return { ...base, texto: version(estado) };

    case 'dbpath':
      return {
        ...base,
        texto: [
          `Carpeta de datos: ${rutaDatos()}`,
          'En la simulación no se crea ni se modifica nada.',
          'Cuando uses "npm run db", mongod guarda ahí sus archivos.',
        ].join('\n'),
      };

    case 'help':
      return { ...base, texto: ayuda() };

    case 'clear':
      return { ...base, texto: '' };

    default:
      throw new ErrorSimulador(
        `El comando "${ast.texto}" no está implementado.`,
        'Escribí "help" para ver los comandos disponibles.'
      );
  }
}

function obtenerGuia() {
  return {
    modo: contenido.MODO,
    titulo: contenido.TITULO,
    descripcion: contenido.DESCRIPCION,
    advertencia: contenido.ADVERTENCIA,
    comandos: contenido.COMANDOS,
    pasos: contenido.PASOS,
    alternativas: contenido.ALTERNATIVAS,
    ejemplo: 'mongod',
  };
}

module.exports = {
  ErrorSimulador,
  parsearLinea,
  construirRespuesta,
  formatearEstado,
  obtenerGuia,
  rutaDatos,
  hostEsperado,
  puertoEsperado,
  esAtlas,
};
