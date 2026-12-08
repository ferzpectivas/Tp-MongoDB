'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const {
  ErrorSimulador,
  parsearLinea,
  construirRespuesta,
  formatearEstado,
  obtenerGuia,
} = require('../src/servidor-simulador');

const conectado = {
  conectado: true,
  db: 'miTienda',
  host: '127.0.0.1:27017',
  atlas: false,
  version: '9.0.8',
  latenciaMs: 3,
};

const desconectado = {
  conectado: false,
  db: 'miTienda',
  host: '127.0.0.1:27017',
  atlas: false,
  error: 'MongoNetworkError',
  mensaje: 'connect ECONNREFUSED 127.0.0.1:27017',
  ayuda: 'No hay un servidor MongoDB escuchando en 127.0.0.1:27017.',
  latenciaMs: 2001,
};

test('reconoce los comandos de la terminal simulada', () => {
  assert.equal(parsearLinea('mongod').tipo, 'mongod');
  assert.equal(parsearLinea('  STATUS  ').tipo, 'status');
  assert.equal(parsearLinea('estado').tipo, 'status');
  assert.equal(parsearLinea('connect').tipo, 'connect');
  assert.equal(parsearLinea('conectar').tipo, 'connect');
  assert.equal(parsearLinea('version').tipo, 'version');
  assert.equal(parsearLinea('dbpath').tipo, 'dbpath');
  assert.equal(parsearLinea('help').tipo, 'help');
  assert.equal(parsearLinea('ayuda').tipo, 'help');
  assert.equal(parsearLinea('clear').tipo, 'clear');
  assert.equal(parsearLinea('limpiar').tipo, 'clear');
});

test('rechaza comandos vacíos, desconocidos o con argumentos', () => {
  assert.throws(() => parsearLinea(''), ErrorSimulador);
  assert.throws(() => parsearLinea('   '), ErrorSimulador);
  assert.throws(() => parsearLinea('rm -rf /'), ErrorSimulador);
  assert.throws(() => parsearLinea('mongod --port 27018'), ErrorSimulador);
  assert.throws(() => parsearLinea('status extra'), ErrorSimulador);
});

test('mongod simula el arranque y refleja una conexión real', () => {
  const respuesta = construirRespuesta('mongod', { estado: conectado });

  assert.equal(respuesta.modo, 'simulacion');
  assert.equal(respuesta.simulado, true);
  assert.equal(respuesta.tipo, 'mongod');
  assert.ok(Array.isArray(respuesta.lineas));

  const texto = respuesta.lineas.map((l) => l.texto).join('\n');
  assert.match(texto, /Waiting for connections/);
  assert.match(texto, /CONECTADO/);
  assert.match(texto, /miTienda/);
  assert.match(texto, /puerto: 127\.0\.0\.1:27017/);
  assert.equal(respuesta.estadoReal.conectado, true);
});

test('mongod explica qué hacer si no hay conexión real', () => {
  const respuesta = construirRespuesta('mongod', { estado: desconectado });
  const texto = respuesta.lineas.map((l) => l.texto).join('\n');

  assert.match(texto, /no hay un MongoDB real/i);
  assert.match(texto, /npm run up/);
  assert.match(texto, /connect/);
  assert.equal(respuesta.estadoReal.conectado, false);
});

test('mongod avisa cuando la URI apunta a Atlas', () => {
  const atlas = {
    conectado: false,
    db: 'miTienda',
    host: 'cluster0.xxxxx.mongodb.net',
    atlas: true,
    ayuda: 'Revisá la cadena de conexión.',
  };
  const respuesta = construirRespuesta('mongod', { estado: atlas });
  const texto = respuesta.lineas.map((l) => l.texto).join('\n');

  assert.match(texto, /Atlas/);
  assert.match(texto, /No hace falta iniciar un mongod local/i);
  assert.match(texto, /servidor: cluster0\.xxxxx\.mongodb\.net/);
  assert.doesNotMatch(texto, /puerto: cluster0/);
});

test('help aclara que es una simulación y lista los comandos', () => {
  const respuesta = construirRespuesta('help');

  assert.equal(respuesta.tipo, 'help');
  assert.match(respuesta.texto, /simulación/i);
  assert.match(respuesta.texto, /mongod/);
  assert.match(respuesta.texto, /npm run up/);
  assert.match(respuesta.texto, /no ejecuta procesos/i);
});

test('status formatea el estado real', () => {
  const respuesta = construirRespuesta('status', { estado: conectado });

  assert.match(respuesta.texto, /CONECTADO/);
  assert.match(respuesta.texto, /miTienda/);
  assert.match(respuesta.texto, /9\.0\.8/);
  assert.match(respuesta.texto, /Local/);
});

test('status muestra la ayuda cuando no hay conexión', () => {
  const respuesta = construirRespuesta('status', { estado: desconectado });

  assert.match(respuesta.texto, /SIN CONEXIÓN/);
  assert.match(respuesta.texto, /No hay un servidor MongoDB/);
});

test('version usa la versión real cuando existe', () => {
  const respuesta = construirRespuesta('version', { estado: conectado });
  assert.match(respuesta.texto, /9\.0\.8/);
});

test('version usa una referencia cuando no hay conexión', () => {
  const respuesta = construirRespuesta('version', { estado: desconectado });
  assert.match(respuesta.texto, /referencia/i);
});

test('dbpath muestra la carpeta data del proyecto', () => {
  const respuesta = construirRespuesta('dbpath');
  assert.match(respuesta.texto, /data/);
  assert.match(respuesta.texto, /no se crea ni se modifica/i);
});

test('clear devuelve el tipo clear sin texto', () => {
  const respuesta = construirRespuesta('clear');
  assert.equal(respuesta.tipo, 'clear');
  assert.equal(respuesta.texto, '');
});

test('la guía expone comandos, pasos, alternativas y advertencia', () => {
  const guia = obtenerGuia();

  assert.equal(guia.modo, 'simulacion');
  assert.ok(guia.comandos.length >= 5);
  assert.ok(guia.pasos.length >= 3);
  assert.ok(guia.alternativas.length >= 2);
  assert.match(guia.advertencia, /simulación/i);
  assert.equal(guia.ejemplo, 'mongod');
});

test('formatearEstado no rompe si falta el estado', () => {
  assert.match(formatearEstado(null), /No se pudo consultar/i);
});
