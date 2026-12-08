'use strict';

// Rutas de la API. Cada endpoint devuelve JSON.

const express = require('express');
const path = require('node:path');
const { BSON } = require('mongodb');
const { EJSON } = BSON;

const config = require('./config');
const db = require('./db');
const { ejecutarLinea, respuestaError } = require('./consola/ejecutor');
const { obtenerSesion } = require('./consola/sesion');
const { ErrorComando } = require('./consola/parser');
const { obtenerEsquema } = require('./esquema');
const { obtenerMeta, ejecutarConsulta } = require('./consultas');
const { recargarSemillas, leerArchivoSemillas } = require('./semillas');
const { aMongosh } = require('./consola/formato');
const simuladorServidor = require('./servidor-simulador');

const router = express.Router();
const cacheContenido = new Map();

function leerContenido(nombre) {
  if (!cacheContenido.has(nombre)) {
    const ruta = path.join(config.RUTA_CONTENIDO, nombre);
    cacheContenido.set(nombre, require(ruta));
  }
  return cacheContenido.get(nombre);
}

function esErrorConexion(error) {
  return Boolean(
    error &&
      (error.name === 'MongoServerSelectionError' ||
        error.name === 'MongoNetworkError' ||
        error.name === 'MongoTimeoutError')
  );
}

function responderError(res, error, base = {}, statusPorDefecto = 500) {
  const respuesta = respuestaError(base, error);

  if (esErrorConexion(error)) {
    return res.status(503).json({
      ...respuesta,
      sin_conexion: true,
      ayuda: db.ayudaConexion(error),
    });
  }

  if (error instanceof ErrorComando) {
    return res.status(400).json(respuesta);
  }

  if (statusPorDefecto === 500) {
    console.error('[API]', error);
  }

  return res.status(statusPorDefecto).json(respuesta);
}

// ------------------------------------------------------------
// Estado y contenido
// ------------------------------------------------------------

router.get('/estado', async (req, res) => {
  const estado = await db.estado();
  res.json({ ok: true, ...estado });
});

router.get('/preguntas', (req, res) => {
  res.json({ ok: true, preguntas: leerContenido('preguntas.js') });
});

router.get('/quiz', (req, res) => {
  res.json({ ok: true, preguntas: leerContenido('quiz.js') });
});

router.get('/consola/ejemplos', (req, res) => {
  res.json({ ok: true, grupos: leerContenido('ejemplos-consola.js') });
});

router.get('/consola/sesion', (req, res) => {
  const sesion = obtenerSesion(req.get('X-Sesion'));
  res.json({ ok: true, dbActual: sesion.dbActual });
});

// ------------------------------------------------------------
// Servidor (simulador didáctico)
// ------------------------------------------------------------

router.get('/servidor/guia', (req, res) => {
  res.json({ ok: true, ...simuladorServidor.obtenerGuia() });
});

router.post('/servidor/simular', async (req, res) => {
  const { linea } = req.body || {};

  if (typeof linea !== 'string' || !linea.trim()) {
    return res.status(400).json({
      ok: false,
      error: { tipo: 'Validacion', mensaje: 'Escribí un comando antes de simular.' },
    });
  }

  try {
    const ast = simuladorServidor.parsearLinea(linea);
    const necesitaEstado = ['mongod', 'status', 'connect', 'version'].includes(ast.tipo);
    const estado = necesitaEstado ? await db.estado() : null;

    res.json({ ok: true, ...simuladorServidor.construirRespuesta(ast, { estado }) });
  } catch (error) {
    if (error instanceof simuladorServidor.ErrorSimulador) {
      return res.status(400).json({
        ok: false,
        error: {
          tipo: 'ComandoNoSoportado',
          mensaje: error.message,
          sugerencia: error.sugerencia,
        },
      });
    }

    console.error('[servidor-simulador]', error);
    res.status(500).json({
      ok: false,
      error: { tipo: 'ErrorInterno', mensaje: 'No se pudo simular el comando.' },
    });
  }
});

// ------------------------------------------------------------
// Consola
// ------------------------------------------------------------

router.post('/consola', async (req, res) => {
  const { linea, confirmar = false } = req.body || {};

  if (typeof linea !== 'string' || !linea.trim()) {
    return res.status(400).json({
      ok: false,
      error: { tipo: 'Validacion', mensaje: 'Escribí un comando antes de ejecutar.' },
    });
  }

  const base = { comando: linea.trim(), mongosh: linea.trim() };

  try {
    const respuesta = await ejecutarLinea({
      linea,
      sesionId: req.get('X-Sesion'),
      confirmar: confirmar === true,
    });
    res.json(respuesta);
  } catch (error) {
    if (esErrorConexion(error)) {
      return responderError(res, error, base, 503);
    }
    if (error instanceof ErrorComando) {
      return responderError(res, error, base, 400);
    }

    console.error('[consola]', error);
    res.status(200).json(respuestaError(base, error));
  }
});

router.post('/demo/duplicar-id', async (req, res) => {
  const base = {
    tipo: 'duplicar-id',
    comando: 'db.productos.insertOne({ _id: <duplicado> })',
    mongosh: 'db.productos.insertOne({ _id: <duplicado> })',
  };

  try {
    const baseDatos = await db.obtenerDb(config.DB_PRINCIPAL);
    const col = baseDatos.collection('productos');

    let original = await col.findOne({ _id: 10 });
    if (!original) original = await col.findOne({});

    if (!original) {
      return res.status(409).json({
        ok: false,
        error: {
          tipo: 'SinDatos',
          mensaje: 'La colección productos está vacía. Cargá los datos de ejemplo y volvé a intentar.',
        },
      });
    }

    const idTexto = aMongosh(original._id);
    base.comando = `db.productos.insertOne({ _id: ${idTexto}, nombre: "Documento duplicado (demo)" })`;
    base.mongosh = base.comando;

    try {
      await col.insertOne({
        _id: original._id,
        nombre: 'Documento duplicado (demo)',
        precio: 0,
      });

      // Si llegó acá, el _id original desapareció: limpiamos la demo.
      await col.deleteOne({
        _id: original._id,
        nombre: 'Documento duplicado (demo)',
      });

      return res.json({
        ...base,
        ok: false,
        error: {
          tipo: 'SinError',
          mensaje: 'No se produjo el error esperado. Probá recargar los datos de ejemplo.',
        },
      });
    } catch (error) {
      if (esErrorConexion(error)) {
        return responderError(res, error, base, 503);
      }
      // El error E11000 es esperado: lo mostramos como resultado didáctico.
      return res.status(200).json(respuestaError(base, error));
    }
  } catch (error) {
    return responderError(res, error, base, 503);
  }
});

// ------------------------------------------------------------
// Esquema y constructor de consultas
// ------------------------------------------------------------

router.get('/esquema', async (req, res) => {
  try {
    const esquema = await obtenerEsquema();
    res.json({ ok: true, ...EJSON.serialize(esquema) });
  } catch (error) {
    responderError(res, error, {}, 503);
  }
});

router.get('/consultas/meta', async (req, res) => {
  try {
    const meta = await obtenerMeta();
    res.json({ ok: true, ...meta });
  } catch (error) {
    responderError(res, error, {}, 503);
  }
});

router.post('/consultas/ejecutar', async (req, res) => {
  const { coleccion, condiciones, logica, limite } = req.body || {};

  if (typeof coleccion !== 'string' || !coleccion.trim()) {
    return res.status(400).json({
      ok: false,
      error: { tipo: 'Validacion', mensaje: 'Elegí una colección.' },
    });
  }

  try {
    const resultado = await ejecutarConsulta({
      coleccion,
      condiciones: Array.isArray(condiciones) ? condiciones : [],
      logica,
      limite,
    });
    res.json({ ok: true, ...EJSON.serialize(resultado) });
  } catch (error) {
    if (esErrorConexion(error)) {
      return responderError(res, error, {}, 503);
    }
    if (error && error.name === 'Error') {
      return res.status(400).json({
        ok: false,
        error: { tipo: 'Validacion', mensaje: error.message },
      });
    }
    responderError(res, error, {}, 500);
  }
});

// ------------------------------------------------------------
// Semillas y colecciones
// ------------------------------------------------------------

router.get('/semillas/archivo', (req, res) => {
  res.json({ ok: true, codigo: leerArchivoSemillas() });
});

router.post('/semillas/recargar', async (req, res) => {
  if (!req.body || req.body.confirmar !== true) {
    return res.status(409).json({
      ok: false,
      requiereConfirmacion: true,
      advertencia:
        'Se eliminarán y recrearán las colecciones productos, clientes y pedidos de miTienda.',
    });
  }

  try {
    const conteos = await recargarSemillas();
    res.json({ ok: true, conteos });
  } catch (error) {
    responderError(res, error, {}, 503);
  }
});

router.get('/colecciones', async (req, res) => {
  try {
    const baseDatos = await db.obtenerDb(config.DB_PRINCIPAL);
    const lista = await baseDatos.listCollections({}, { nameOnly: true }).toArray();
    res.json({
      ok: true,
      db: config.DB_PRINCIPAL,
      colecciones: lista.map((c) => c.name).sort((a, b) => a.localeCompare(b)),
    });
  } catch (error) {
    responderError(res, error, {}, 503);
  }
});

module.exports = router;
