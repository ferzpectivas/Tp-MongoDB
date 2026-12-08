'use strict';

// Prueba de humo de la app completa.
// Requiere que MongoDB y el servidor estén corriendo:
//   Terminal 1: npm run db
//   Terminal 2: npm start
//   Terminal 3: npm run smoke
//
// Al terminar deja los datos de ejemplo recargados (12/6/6).

const BASE = process.env.SMOKE_URL || 'http://127.0.0.1:3000';
const SESION = `smoke-${Date.now()}`;

let total = 0;
let fallos = 0;

function afirmar(condicion, mensaje) {
  if (!condicion) throw new Error(mensaje);
}

async function pedir(ruta, opciones = {}) {
  const headers = { 'X-Sesion': SESION, ...(opciones.headers || {}) };
  if (opciones.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const respuesta = await fetch(BASE + ruta, { ...opciones, headers });
  let datos = null;

  try {
    datos = await respuesta.json();
  } catch {
    datos = null;
  }

  return { respuesta, datos };
}

async function consola(linea, confirmar = false) {
  const { datos } = await pedir('/api/consola', {
    method: 'POST',
    body: JSON.stringify({ linea, confirmar }),
  });
  return datos;
}

async function prueba(nombre, fn) {
  total += 1;
  try {
    await fn();
    console.log(`  OK   ${nombre}`);
  } catch (error) {
    fallos += 1;
    console.log(`  FALLA ${nombre}`);
    console.log(`        ${error.message}`);
  }
}

async function preflight() {
  let estado;
  try {
    const { datos } = await pedir('/api/estado');
    estado = datos;
  } catch (error) {
    console.error(`\nNo se pudo conectar con ${BASE}.`);
    console.error('Arrancá MongoDB con "npm run db" y el servidor con "npm start".\n');
    process.exit(1);
  }

  if (!estado || !estado.conectado) {
    console.error('\nEl servidor responde, pero MongoDB no está conectado.');
    console.error(estado?.ayuda || 'Revisá MONGODB_URI y que mongod esté corriendo.\n');
    process.exit(1);
  }

  const { datos } = await pedir('/api/semillas/recargar', {
    method: 'POST',
    body: JSON.stringify({ confirmar: true }),
  });

  if (!datos || !datos.ok) {
    console.error('\nNo se pudieron recargar los datos de ejemplo.');
    console.error(JSON.stringify(datos, null, 2));
    process.exit(1);
  }
}

async function limpiar() {
  try {
    await pedir('/api/semillas/recargar', {
      method: 'POST',
      body: JSON.stringify({ confirmar: true }),
    });
  } catch {
    // La limpieza es best-effort.
  }

  try {
    await consola('use smokeBase');
    await consola('db.dropDatabase()', true);
    await consola('use miTienda');
  } catch {
    // La base de prueba puede no existir.
  }
}

async function main() {
  console.log('\nMongoAprende · prueba de humo');
  console.log(`Servidor: ${BASE}\n`);

  await preflight();

  await prueba('GET /api/estado responde y está conectado', async () => {
    const { datos } = await pedir('/api/estado');
    afirmar(datos.ok === true, 'La respuesta no tiene ok:true');
    afirmar(datos.conectado === true, 'MongoDB no está conectado');
    afirmar(datos.db === 'miTienda', `La base principal es ${datos.db}`);
  });

  await prueba('Las 36 preguntas tienen respuesta y fuente', async () => {
    const { datos } = await pedir('/api/preguntas');
    afirmar(Array.isArray(datos.preguntas), 'preguntas no es un array');
    afirmar(datos.preguntas.length === 36, `Hay ${datos.preguntas.length} preguntas`);
    afirmar(
      datos.preguntas.every((p) => Array.isArray(p.bloques) && p.bloques.length > 0),
      'Hay preguntas sin bloques de respuesta'
    );
    afirmar(
      datos.preguntas.every((p) => typeof p.fuente === 'string' && p.fuente.startsWith('http')),
      'Hay preguntas sin fuente'
    );
  });

  await prueba('El quiz tiene 15 preguntas válidas', async () => {
    const { datos } = await pedir('/api/quiz');
    afirmar(datos.preguntas.length === 15, `Hay ${datos.preguntas.length} preguntas`);
    afirmar(
      datos.preguntas.every(
        (p) =>
          Array.isArray(p.opciones) &&
          p.opciones.length === 4 &&
          Number.isInteger(p.correcta) &&
          p.correcta >= 0 &&
          p.correcta < 4
      ),
      'Alguna pregunta del quiz tiene opciones o índice inválido'
    );
  });

  await prueba('La paleta de la consola tiene ejemplos', async () => {
    const { datos } = await pedir('/api/consola/ejemplos');
    afirmar(Array.isArray(datos.grupos) && datos.grupos.length >= 5, 'Faltan grupos de ejemplos');
    const comandos = datos.grupos.flatMap((g) => g.comandos || []);
    afirmar(comandos.length >= 20, `Solo hay ${comandos.length} comandos de ejemplo`);
  });

  await prueba('La guía del servidor simulado está disponible', async () => {
    const { datos } = await pedir('/api/servidor/guia');
    afirmar(datos.ok === true, 'La guía no tiene ok:true');
    afirmar(datos.modo === 'simulacion', `El modo es ${datos.modo}`);
    afirmar(Array.isArray(datos.comandos) && datos.comandos.length >= 5, 'Faltan comandos');
    afirmar(Array.isArray(datos.pasos) && datos.pasos.length >= 3, 'Faltan pasos');
    afirmar(
      String(datos.advertencia).toLowerCase().includes('simulación'),
      'Falta la advertencia de simulación'
    );
  });

  await prueba('La terminal simulada reproduce mongod', async () => {
    const { datos } = await pedir('/api/servidor/simular', {
      method: 'POST',
      body: JSON.stringify({ linea: 'mongod' }),
    });
    afirmar(datos.ok === true, 'mongod devolvió ok:false');
    afirmar(datos.modo === 'simulacion', 'No está en modo simulación');
    afirmar(datos.simulado === true, 'No está marcado como simulado');
    afirmar(Array.isArray(datos.lineas) && datos.lineas.length >= 5, 'Faltan líneas de salida');
    afirmar(
      datos.lineas.some((l) => String(l.texto).includes('Waiting for connections')),
      'No muestra Waiting for connections'
    );
    afirmar(datos.estadoReal && datos.estadoReal.conectado === true, 'No refleja la conexión real');
  });

  await prueba('La terminal simulada responde help', async () => {
    const { datos } = await pedir('/api/servidor/simular', {
      method: 'POST',
      body: JSON.stringify({ linea: 'help' }),
    });
    afirmar(datos.ok === true, 'help devolvió ok:false');
    afirmar(datos.texto.includes('mongod'), 'La ayuda no menciona mongod');
    afirmar(/simulación/i.test(datos.texto), 'La ayuda no aclara que es una simulación');
  });

  await prueba('La terminal simulada rechaza comandos desconocidos', async () => {
    const { respuesta, datos } = await pedir('/api/servidor/simular', {
      method: 'POST',
      body: JSON.stringify({ linea: 'rm -rf /' }),
    });
    afirmar(respuesta.status === 400, `Devolvió ${respuesta.status}`);
    afirmar(datos && datos.ok === false, 'No devolvió ok:false');
    afirmar(datos.error && datos.error.sugerencia, 'Falta la sugerencia');
  });

  await prueba('El esquema incluye las tres colecciones', async () => {
    const { datos } = await pedir('/api/esquema');
    afirmar(datos.ok === true && datos.db === 'miTienda', 'Respuesta de esquema inválida');
    const nombres = datos.colecciones.map((c) => c.nombre);
    for (const esperada of ['productos', 'clientes', 'pedidos']) {
      afirmar(nombres.includes(esperada), `Falta la colección ${esperada}`);
    }
    const productos = datos.colecciones.find((c) => c.nombre === 'productos');
    afirmar(productos.campos.some((c) => c.nombre === 'precio'), 'productos no tiene precio');
    afirmar(productos.bsonBytes > 0, 'No se calculó el tamaño BSON');
  });

  await prueba('El constructor conoce campos, operadores y lógicas', async () => {
    const { datos } = await pedir('/api/consultas/meta');
    afirmar(datos.ok === true, 'La meta no tiene ok:true');
    afirmar(datos.colecciones.length >= 3, 'Faltan colecciones en la meta');
    for (const operador of ['$eq', '$ne', '$gt', '$gte', '$lt', '$lte', '$in', '$nin']) {
      afirmar(datos.operadores.includes(operador), `Falta el operador ${operador}`);
    }
    for (const logica of ['$and', '$or', '$nor']) {
      afirmar(datos.logicas.includes(logica), `Falta la lógica ${logica}`);
    }
  });

  await prueba('El constructor ejecuta un filtro real', async () => {
    const { datos } = await pedir('/api/consultas/ejecutar', {
      method: 'POST',
      body: JSON.stringify({
        coleccion: 'productos',
        logica: '$and',
        condiciones: [{ campo: 'precio', operador: '$gte', valor: 50 }],
        limite: 5,
      }),
    });
    afirmar(datos.ok === true, 'La consulta devolvió ok:false');
    afirmar(datos.total >= 1, 'La consulta no encontró documentos');
    afirmar(datos.documentos.length <= 5, 'No se respetó el límite');
    afirmar(datos.comando.includes('db.productos.find'), 'El comando generado es inválido');
  });

  await prueba('La consola ejecuta find por _id', async () => {
    const datos = await consola('db.productos.find({ _id: 10 })');
    afirmar(datos.ok === true, 'find devolvió ok:false');
    afirmar(datos.resultado.documentos.length === 1, 'No encontró el producto 10');
    afirmar(datos.texto.includes('_id: 10'), 'La salida no muestra el _id');
  });

  await prueba('use cambia la base de la sesión', async () => {
    const datos = await consola('use smokeBase');
    afirmar(datos.ok === true, 'use devolvió ok:false');
    afirmar(datos.dbActual === 'smokeBase', `dbActual es ${datos.dbActual}`);
  });

  await prueba('insertOne devuelve acknowledged e insertedId', async () => {
    const datos = await consola('db.smoke.insertOne({ nombre: "prueba", valor: 1 })');
    afirmar(datos.ok === true, 'insertOne devolvió ok:false');
    afirmar(datos.informe && datos.informe.acknowledged === true, 'Falta acknowledged');
    afirmar(datos.informe.insertedId && datos.informe.insertedId.$oid, 'Falta insertedId');
  });

  await prueba('insertMany inserta dos documentos', async () => {
    const datos = await consola('db.smoke.insertMany([{ n: 1 }, { n: 2 }])');
    afirmar(datos.ok === true, 'insertMany devolvió ok:false');
    afirmar(datos.informe.insertedCount === 2, 'insertedCount no es 2');
  });

  await prueba('deleteMany pide confirmación y luego borra', async () => {
    const sinConfirmar = await consola('db.smoke.deleteMany({})');
    afirmar(sinConfirmar.ok === false, 'No pidió confirmación');
    afirmar(sinConfirmar.requiereConfirmacion === true, 'Falta requiereConfirmacion');
    afirmar(sinConfirmar.impacto.coincidencias === 3, 'El impacto no coincide con 3 documentos');

    const confirmado = await consola('db.smoke.deleteMany({})', true);
    afirmar(confirmado.ok === true, 'El borrado confirmado falló');
    afirmar(confirmado.resultado.deletedCount === 3, 'deletedCount no es 3');
  });

  await prueba('dropDatabase pide confirmación y elimina smokeBase', async () => {
    const sinConfirmar = await consola('db.dropDatabase()');
    afirmar(sinConfirmar.requiereConfirmacion === true, 'No pidió confirmación');
    const confirmado = await consola('db.dropDatabase()', true);
    afirmar(confirmado.ok === true, 'El dropDatabase confirmado falló');
    await consola('use miTienda');
  });

  await prueba('El duplicado de _id devuelve E11000 real', async () => {
    const { datos } = await pedir('/api/demo/duplicar-id', {
      method: 'POST',
      body: JSON.stringify({}),
    });
    afirmar(datos.ok === false, 'La demo no devolvió ok:false');
    afirmar(datos.error && datos.error.codigo === 11000, 'El código no es 11000');
    afirmar(datos.error.mensaje.includes('E11000'), 'El mensaje no incluye E11000');
    afirmar(datos.error.claveDuplicada, 'Falta la clave duplicada');
  });

  await prueba('updateOne modifica un documento real', async () => {
    const datos = await consola(
      'db.productos.updateOne({ _id: 10 }, { $set: { precio: 51 } })'
    );
    afirmar(datos.ok === true, 'updateOne devolvió ok:false');
    afirmar(datos.resultado.matchedCount === 1, 'matchedCount no es 1');
    afirmar(datos.resultado.modifiedCount === 1, 'modifiedCount no es 1');
    afirmar(datos.resultado.documento.precio === 51, 'El documento no quedó con precio 51');
  });

  await prueba('deleteOne informa coincidencias múltiples', async () => {
    const datos = await consola('db.productos.deleteOne({ precio: 50 })');
    afirmar(datos.ok === true, 'deleteOne devolvió ok:false');
    afirmar(datos.resultado.deletedCount === 1, 'deletedCount no es 1');
    afirmar(datos.resultado.coincidencias >= 2, 'No detectó múltiples coincidencias');
    afirmar(Boolean(datos.advertencia), 'No mostró la advertencia');
  });

  await prueba('Recargar semillas deja 12/6/6', async () => {
    const { datos } = await pedir('/api/semillas/recargar', {
      method: 'POST',
      body: JSON.stringify({ confirmar: true }),
    });
    afirmar(datos.ok === true, 'La recarga falló');
    afirmar(datos.conteos.productos === 12, 'productos no es 12');
    afirmar(datos.conteos.clientes === 6, 'clientes no es 6');
    afirmar(datos.conteos.pedidos === 6, 'pedidos no es 6');
  });

  await prueba('Las ocho páginas HTML responden 200', async () => {
    const paginas = [
      'index.html',
      'esquema.html',
      'semillas.html',
      'servidor.html',
      'consola.html',
      'consultas.html',
      'quiz.html',
      'atlas.html',
    ];

    for (const pagina of paginas) {
      const respuesta = await fetch(`${BASE}/${pagina}`);
      const texto = await respuesta.text();
      afirmar(respuesta.status === 200, `${pagina} devolvió ${respuesta.status}`);
      afirmar(texto.includes('<!DOCTYPE html>'), `${pagina} no es HTML`);
      afirmar(texto.includes('MongoAprende'), `${pagina} no tiene el título de la app`);
    }
  });

  await prueba('Una ruta inexistente devuelve 404', async () => {
    const respuesta = await fetch(`${BASE}/ruta-que-no-existe`);
    const texto = await respuesta.text();
    afirmar(respuesta.status === 404, `Devolvió ${respuesta.status}`);
    afirmar(texto.includes('404'), 'La página 404 no muestra el código');
  });

  await prueba('Una ruta de API inexistente devuelve JSON 404', async () => {
    const { respuesta, datos } = await pedir('/api/ruta-que-no-existe');
    afirmar(respuesta.status === 404, `Devolvió ${respuesta.status}`);
    afirmar(datos && datos.ok === false, 'La API no devolvió ok:false');
  });

  await limpiar();

  console.log(`\nResultado: ${total - fallos}/${total} pruebas OK`);
  if (fallos > 0) {
    console.log('Revisá los errores de arriba.\n');
    process.exitCode = 1;
  } else {
    console.log('Todo funcionando. Los datos quedaron en 12/6/6.\n');
  }
}

main().catch(async (error) => {
  console.error('\nError inesperado en la prueba de humo:');
  console.error(error);
  await limpiar();
  process.exitCode = 1;
});
