# Procedimientos — MongoAprende

Este documento cuenta **cómo se construyó MongoAprende, en qué orden y por qué**. Está pensado para que puedas seguir el proyecto paso a paso aunque no hayas usado Express ni el driver de MongoDB antes.

La idea no es repetir el código completo, sino explicar las decisiones, los comandos, los archivos que se fueron creando y las pruebas que confirman que todo funciona.

---

## Índice

1. [Punto de partida](#1-punto-de-partida)
2. [Análisis del enunciado](#2-análisis-del-enunciado)
3. [Decisiones de diseño](#3-decisiones-de-diseño)
4. [Paso 1 — Estructura y configuración](#4-paso-1--estructura-y-configuración)
5. [Paso 2 — Conexión a MongoDB](#5-paso-2--conexión-a-mongodb)
6. [Paso 3 — Motor de la consola](#6-paso-3--motor-de-la-consola)
7. [Paso 4 — Datos de ejemplo](#7-paso-4--datos-de-ejemplo)
8. [Paso 5 — API HTTP](#8-paso-5--api-http)
9. [Paso 6 — Esquema y constructor de consultas](#9-paso-6--esquema-y-constructor-de-consultas)
10. [Paso 7 — Contenido educativo](#10-paso-7--contenido-educativo)
11. [Paso 8 — Frontend](#11-paso-8--frontend)
12. [Paso 9 — Pruebas](#12-paso-9--pruebas)
13. [Paso 10 — Documentación y demo](#13-paso-10--documentación-y-demo)
14. [Problemas encontrados y soluciones](#14-problemas-encontrados-y-soluciones)
15. [Verificación final](#15-verificación-final)
16. [Mejoras posibles](#16-mejoras-posibles)

---

## 1. Punto de partida

### Objetivo

Construir una aplicación web educativa llamada **MongoAprende** que permita:

- estudiar las **36 preguntas** del TP de MongoDB con respuestas y fuentes;
- ejecutar **comandos reales** contra una base MongoDB;
- ver el **esquema vivo** de la base;
- armar **consultas con operadores** de comparación y lógicos;
- practicar con **datos de ejemplo**;
- autoevaluarse con un **quiz**;
- documentar el uso de **MongoDB Atlas M0**.

### Material de partida

- `Preguntas.md`: enunciado original del TP con las 36 preguntas.
- `Plan_Prompt_App_MongoAprende.md`: plan inicial de la app.
- `Pasos.md`: borrador de pasos.
- `datos.js`: archivo de semillas que ya existía y se adaptó.

### Entorno detectado

| Elemento | Versión / estado |
|---|---|
| Node.js | v26.13.0 |
| npm | 11.20.0 |
| MongoDB Server | 9.0.8 instalado |
| mongosh | 2.14.3 instalado |
| Driver `mongodb` | 7.9.1 |
| Express | 5.3.0 |
| Sistema | Windows |
| Servicio MongoDB | No estaba corriendo al comenzar |

Como MongoDB no estaba corriendo, la app incluye un script `npm run db` que crea la carpeta `data/` y levanta `mongod` localmente. Así no hace falta instalar un servicio de Windows ni pelear con permisos.

---

## 2. Análisis del enunciado

Antes de escribir código se agruparon las 36 preguntas por tema. Eso definió qué páginas hacían falta y qué datos debía exponer la API.

| Bloque | Preguntas | Dónde se cubre |
|---|---|---|
| Fundamentos | 1 a 7 | Teoría + esquema |
| Instalación y herramientas | 8 a 10 | Teoría + guía local |
| Bases y colecciones | 11 a 15 | Teoría + consola (`use`, `show dbs`, `createCollection`) |
| CRUD | 18 a 26 | Teoría + consola (`insert`, `find`, `update`, `delete`) |
| Operadores y consultas | 16, 17, 27 a 34 | Teoría + constructor de consultas + consola |
| Datos de ejemplo | 35 | Página Datos + `datos.js` |
| Atlas | 36 | Página Atlas |

La conclusión fue que una app de solo teoría no alcanzaba: el TP pide **ver resultados reales**, incluidos los informes de escritura y el error de clave duplicada. Por eso la consola se convirtió en el centro del proyecto.

---

## 3. Decisiones de diseño

| Decisión | Por qué | Consecuencia |
|---|---|---|
| **Express 5 + driver oficial `mongodb`** | El TP necesita ver `acknowledged`, `insertedId`, `matchedCount`, etc. Mongoose los abstrae. | El backend habla BSON directamente y los informes son reales. |
| **Frontend sin frameworks** | El objetivo es didáctico y el proyecto no necesita build. | HTML + CSS + módulos ES puros; se abre con el servidor y listo. |
| **Backend en CommonJS** | `datos.js` tiene que funcionar con `require()` y con `load()` de mongosh. | Un solo archivo de semillas para Node y para la consola. |
| **Parser con lista blanca** | No se puede ejecutar JavaScript arbitrario en el servidor. | La consola es segura dentro de lo posible y didáctica. |
| **`use` por sesión** | Varias pestañas pueden practicar bases distintas. | Header `X-Sesion` y un `Map` en memoria con vencimiento. |
| **Productos con `_id` numérico** | Reproducir el ejemplo del TP (`_id: 10`) y facilitar las consultas. | Los pedidos referencian productos por número; clientes y pedidos usan `ObjectId`. |
| **Contenido en módulos JS** | Evita parsear JSON a mano y permite comentarios. | `src/contenido/*.js` se carga con `require()` y se cachea. |
| **Confirmaciones explícitas** | La consola no tiene autenticación y puede borrar datos. | `deleteMany`, `updateMany`, `drop`, `dropDatabase` y `load()` piden confirmación. |
| **Base principal fija `miTienda`** | Las páginas de esquema y consultas necesitan un contexto estable. | La consola puede cambiar de base, pero el resto sigue en `miTienda`. |

### Sobre los nombres de bases del TP

`Preguntas.md` usa ejemplos con `miBase`, `miNuevaBase` y `tienda`. La demo usa **`miTienda`** para unificar todo. En la teoría se explican los nombres originales y se aclara que el concepto es el mismo.

---

## 4. Paso 1 — Estructura y configuración

### 4.1 Archivos base

Se creó esta estructura inicial:

```text
AppMongoDB/
├─ package.json
├─ .env.example
├─ .gitignore
├─ server.js
├─ datos.js
└─ src/
   ├─ config.js
   └─ db.js
```

| Archivo | Para qué sirve |
|---|---|
| `package.json` | Dependencias y comandos (`start`, `dev`, `db`, `seed`, `test`, `check`, `smoke`, `links`). |
| `.env.example` | Plantilla de configuración; se copia como `.env`. |
| `.gitignore` | Evita subir `node_modules/`, `.env`, `data/` y logs. |
| `server.js` | Punto de entrada de Express. |
| `src/config.js` | Lee variables de entorno y define límites. |
| `src/db.js` | Conexión única, estado y ayuda de conexión. |

### 4.2 Dependencias

Se instalaron solo cuatro dependencias de producción:

```powershell
npm install express mongodb json5 dotenv
```

| Paquete | Uso |
|---|---|
| `express` | Servidor HTTP y rutas. |
| `mongodb` | Driver oficial. |
| `json5` | Permite claves sin comillas y comillas simples en la consola. |
| `dotenv` | Carga `.env`. |

No hay dependencias de frontend ni de build.

### 4.3 Configuración

`.env.example` contiene:

```env
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=miTienda
PORT=3000
HOST=127.0.0.1
```

Para empezar:

```powershell
copy .env.example .env
```

`src/config.js` centraliza los valores y los límites didácticos:

```js
module.exports = {
  RAIZ,
  URI: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017',
  DB_PRINCIPAL: process.env.MONGODB_DB || 'miTienda',
  PUERTO: Number(process.env.PORT) || 3000,
  HOST: process.env.HOST || '127.0.0.1',

  LIMITE_DOCS: 50,
  LIMITE_INSERT_MANY: 100,
  MAX_TIME_MS: 5000,

  RUTA_DATOS: path.join(RAIZ, 'datos.js'),
  RUTA_CONTENIDO: path.join(__dirname, 'contenido'),

  NOMBRES_DB_RESERVADOS: ['admin', 'local', 'config'],
};
```

**Por qué límites:** una consola educativa no debería devolver millones de documentos ni aceptar un `insertMany` gigante. Los límites también protegen la demo en vivo.

### 4.4 Script para levantar MongoDB

`scripts/iniciar-db.js` crea `./data` y ejecuta:

```powershell
mongod --dbpath ./data --port 27017 --bind_ip 127.0.0.1
```

Si `mongod` no está en el `PATH`, el script muestra una ayuda con la ruta habitual de Windows y sugiere definir `MONGOD_BIN`.

---

## 5. Paso 2 — Conexión a MongoDB

### 5.1 Un solo cliente

`src/db.js` mantiene un único `MongoClient` y una promesa de conexión compartida:

```js
let cliente = null;
let promesaConexion = null;

async function obtenerCliente() {
  if (cliente) return cliente;

  if (!promesaConexion) {
    promesaConexion = (async () => {
      const nuevo = new MongoClient(config.URI, opcionesCliente());
      await nuevo.connect();
      cliente = nuevo;
      return nuevo;
    })().catch((error) => {
      promesaConexion = null;
      throw error;
    });
  }

  return promesaConexion;
}
```

Esto evita abrir una conexión por request y permite reintentar si MongoDB estaba apagado al arrancar la app.

### 5.2 Opciones de conexión

```js
{
  serverSelectionTimeoutMS: 2000,
  connectTimeoutMS: 2000,
  socketTimeoutMS: 10000,
  maxPoolSize: 10,
}
```

El timeout corto es intencional: si MongoDB no está, la interfaz debe avisar rápido en lugar de quedar colgada.

### 5.3 Estado y ayuda

`estado()` hace un `ping`, obtiene la versión del servidor y devuelve:

```json
{
  "conectado": true,
  "db": "miTienda",
  "host": "127.0.0.1:27017",
  "atlas": false,
  "version": "9.0.8",
  "latenciaMs": 2
}
```

`ayudaConexion()` traduce errores típicos:

| Error | Ayuda |
|---|---|
| `ECONNREFUSED` | «No hay un servidor MongoDB escuchando… ejecutá `npm run db`». |
| `authentication failed` / `bad auth` | Revisar usuario y contraseña en `.env`. |
| `IP` / `whitelist` | Habilitar la IP en Atlas. |
| `ENOTFOUND` / `querySrv` | Revisar internet, DNS y la cadena de Atlas. |

El indicador de conexión de todas las páginas consume este estado.

---

## 6. Paso 3 — Motor de la consola

La consola se dividió en cuatro módulos con responsabilidades claras:

| Archivo | Responsabilidad |
|---|---|
| `src/consola/parser.js` | Texto → AST seguro. |
| `src/consola/sesion.js` | Base actual por sesión. |
| `src/consola/formato.js` | Salida estilo mongosh y EJSON. |
| `src/consola/ejecutor.js` | AST → operaciones reales contra MongoDB. |

### 6.1 Parser: texto a estructura

El parser **no usa `eval`**. Reconoce:

- `use <base>`, `db`, `show dbs`, `show collections`, `help`;
- `load("datos.js")`;
- `db.createCollection("nombre", opciones?)`;
- `db.<coleccion>.<metodo>(...)`;
- cadenas opcionales `.limit(n)` y `.sort({...})`.

Los argumentos se interpretan con **JSON5**, lo que permite:

```js
db.productos.find({ precio: { $gt: 50 } })
db.productos.insertOne({ nombre: 'Prueba', precio: 10 })
```

También se traducen `ObjectId("...")`, `ISODate("...")` y `new Date("...")` a valores BSON reales mediante centinelas, sin evaluar código.

**Validaciones de seguridad:**

- nombres de colección: letras, números y guion bajo, empezando con letra;
- nombres de base: misma regla y sin `admin`, `local` ni `config`;
- claves prohibidas: `__proto__`, `constructor`, `prototype`;
- operadores prohibidos: `$where`, `$function`, `$accumulator`;
- solo números finitos y valores JSON válidos.

### 6.2 Sesiones

Cada pestaña genera un ID con `crypto.randomUUID()` y lo manda en el header `X-Sesion`.

```js
const sesiones = new Map();
const TTL_MS = 2 * 60 * 60 * 1000;

function obtenerSesion(id) {
  // ...
  sesion = { id, dbActual: config.DB_PRINCIPAL, actualizadoEn: Date.now() };
}
```

Así `use miNuevaBase` en una pestaña no cambia la base de otra. Las sesiones viejas se limpian a las 2 horas.

### 6.3 Formato de salida

`aMongosh()` convierte documentos a texto legible:

```js
ObjectId('650000000000000000000101')
ISODate('2025-03-15T10:00:00.000Z')
{
  _id: 10,
  nombre: "Teclado",
  precio: 50
}
```

`serializar()` usa **EJSON** para enviar `ObjectId` y `Date` por HTTP sin perder tipo.

> **Detalle del driver 7:** `EJSON` no se exporta directamente desde `mongodb`. Hay que importarlo así:
>
> ```js
> const { BSON } = require('mongodb');
> const { EJSON } = BSON;
> ```

### 6.4 Ejecutor

El ejecutor recibe el AST y ejecuta operaciones reales:

| Método | Qué hace | Informe que muestra |
|---|---|---|
| `insertOne` | Inserta un documento. | `acknowledged`, `insertedId`. |
| `insertMany` | Inserta un array (máx. 100). | `acknowledged`, `insertedIds`, `insertedCount`. |
| `find` | Busca con filtro, proyección, `sort` y `limit` (máx. 50). | Documentos, total y mostrados. |
| `findOne` | Devuelve el primero. | Documento o `null`. |
| `countDocuments` | Cuenta coincidencias. | Total. |
| `deleteOne` | Borra el primero. | `deletedCount` + advertencia si había más. |
| `deleteMany` | Borra todos (con confirmación). | `deletedCount` + impacto. |
| `updateOne` | Modifica el primero. | `matchedCount`, `modifiedCount`, documento. |
| `updateMany` | Modifica todos (con confirmación). | `matchedCount`, `modifiedCount`. |
| `drop` | Elimina la colección (con confirmación). | `true` / `false`. |
| `dropDatabase` | Elimina la base (con confirmación). | `{ ok: 1, dropped }`. |
| `createCollection` | Crea una colección. | `{ ok: 1 }`. |

**Actualizaciones:** se validan los operadores `$set`, `$unset`, `$inc`, `$mul`, `$rename`, `$min`, `$max`, `$currentDate`, `$push`, `$pull`, `$addToSet` y `$pop`. No se aceptan reemplazos completos sin operador.

### 6.5 Confirmaciones

Las operaciones destructivas no se ejecutan en el primer intento. El ejecutor devuelve:

```json
{
  "ok": false,
  "requiereConfirmacion": true,
  "accion": "deleteMany",
  "impacto": { "coleccion": "productos", "coincidencias": 2 },
  "advertencia": "Se eliminarán 2 documento(s) de productos..."
}
```

La interfaz muestra el impacto y dos botones. Si el usuario confirma, reenvía la misma línea con `confirmar: true`.

### 6.6 Errores didácticos

`respuestaError()` traduce errores de MongoDB:

| Código | Explicación que se muestra |
|---|---|
| `11000` / `11001` | `_id` duplicado: el índice único rechaza la inserción. |
| `48` | La colección ya existe. |
| `26` | La colección o base no existe. |
| `13` | El usuario no tiene permisos. |
| `2` | Valor rechazado por MongoDB. |
| `MongoServerSelectionError` | No hay conexión. |

El caso estrella es el **E11000 real**: el endpoint `/api/demo/duplicar-id` busca el producto `_id: 10`, intenta insertar otro documento con ese mismo `_id` y devuelve el error verdadero con `keyValue`.

---

## 7. Paso 4 — Datos de ejemplo

### 7.1 Composición

`datos.js` genera:

- **12 productos** con `_id` del 1 al 12;
- **6 clientes** con `ObjectId` estables;
- **6 pedidos** con ítems embebidos y total calculado.

Los `ObjectId` se generan con un patrón estable:

```js
const oid = (n) => new ObjectId('65000000000000000000' + String(n).padStart(4, '0'));
```

Así las consultas de la teoría siempre apuntan a los mismos documentos, incluso después de recargar.

Los pedidos calculan el total a partir de los ítems:

```js
const pedido = (numero, clienteId, items, fechaIso) => ({
  _id: oid(numero),
  clienteId,
  items,
  total: items.reduce((suma, i) => suma + i.cantidad * i.precio, 0),
  fecha: new Date(fechaIso),
});
```

### 7.2 Doble modo

El archivo detecta el entorno:

```js
const esMongosh = typeof db !== 'undefined' && typeof print === 'function';
```

- **mongosh:** usa `db.getSiblingDB('miTienda')`, elimina y recrea las colecciones, e imprime el resultado.
- **Node:** exporta los arrays para que `src/semillas.js` los inserte con el driver.

Esto evita mantener dos archivos de datos y permite que el botón de recarga y `npm run seed` usen exactamente la misma información.

### 7.3 Recarga

`src/semillas.js`:

1. elimina `productos`, `clientes` y `pedidos` (ignora el código 26 si no existían);
2. las vuelve a crear con `insertMany`;
3. devuelve los conteos.

No toca otras colecciones que el usuario haya creado. La recarga siempre pide confirmación en la interfaz y en la API.

---

## 8. Paso 5 — API HTTP

### 8.1 Organización

`server.js` configura:

- `express.json({ limit: '256kb' })`;
- un log simple de método, ruta, estado y duración;
- `/api` con el router de `src/rutas.js`;
- archivos estáticos de `public/` sin caché larga;
- página 404 para rutas web y JSON 404 para rutas de API;
- manejo central de errores, incluido JSON inválido.

`src/rutas.js` expone:

| Método | Ruta | Función |
|---|---|---|
| `GET` | `/api/estado` | Estado de la conexión. |
| `GET` | `/api/preguntas` | 36 preguntas. |
| `GET` | `/api/quiz` | 15 preguntas del quiz. |
| `GET` | `/api/consola/ejemplos` | Grupos de la paleta. |
| `GET` | `/api/consola/sesion` | Base actual de la sesión. |
| `POST` | `/api/consola` | Ejecuta una línea. |
| `POST` | `/api/demo/duplicar-id` | Fuerza un E11000. |
| `GET` | `/api/esquema` | Esquema vivo. |
| `GET` | `/api/consultas/meta` | Metadatos del constructor. |
| `POST` | `/api/consultas/ejecutar` | Ejecuta un filtro. |
| `GET` | `/api/semillas/archivo` | Código de `datos.js`. |
| `POST` | `/api/semillas/recargar` | Recarga con confirmación. |
| `GET` | `/api/colecciones` | Lista de colecciones. |

### 8.2 Manejo de errores

`responderError()` distingue:

- **error de conexión** → HTTP 503 + `sin_conexion` + ayuda;
- **error de comando** → HTTP 400;
- **error interno** → HTTP 500.

La consola, en cambio, devuelve HTTP 200 con `ok: false` para que el frontend muestre el error como parte de la salida y no como una falla de red.

### 8.3 Contenido cacheado

Las preguntas, el quiz y los ejemplos se cargan una vez:

```js
const cacheContenido = new Map();

function leerContenido(nombre) {
  if (!cacheContenido.has(nombre)) {
    cacheContenido.set(nombre, require(path.join(config.RUTA_CONTENIDO, nombre)));
  }
  return cacheContenido.get(nombre);
}
```

Como el contenido es estático, no tiene sentido leerlo en cada request.

---

## 9. Paso 6 — Esquema y constructor de consultas

### 9.1 Esquema vivo

`src/esquema.js`:

1. lista las colecciones de `miTienda`;
2. cuenta los documentos de cada una;
3. toma una muestra de hasta 5;
4. infiere campos y tipos con `src/util/tipos.js`;
5. serializa el primer documento a BSON y guarda los primeros 256 bytes en hexadecimal.

La página **Esquema** muestra:

- base, cantidad de colecciones, documentos y campos distintos;
- árbol de colecciones con conteo;
- tabla de campos con tipos y ejemplo;
- documento de ejemplo formateado como mongosh;
- bytes BSON.

Esto sirve para explicar que MongoDB no impone un esquema rígido: los tipos se infieren de los datos reales.

### 9.2 Constructor de consultas

`src/consultas.js` valida todo contra el esquema:

- colección existente;
- campo existente y de tipo simple (no arrays u objetos);
- operador permitido;
- valor coercido al tipo del campo;
- máximo 10 condiciones;
- límite entre 1 y 50.

Los operadores son:

```text
$eq  $ne  $gt  $gte  $lt  $lte  $in  $nin  $exists
```

Las lógicas son:

```text
$and  $or  $nor
```

Cada condición puede negarse con `$not`. El filtro se construye así:

```js
let expresion = { [operador]: valor };
if (negar) expresion = { $not: expresion };
return { [campo]: expresion };
```

La respuesta incluye el filtro, los documentos, el total, los mostrados y el **comando equivalente**:

```js
db.productos.find({ precio: { $gte: 50 } }).limit(20)
```

Ese comando se puede copiar o abrir directamente en la consola.

---

## 10. Paso 7 — Contenido educativo

### 10.1 Las 36 preguntas

`src/contenido/preguntas.js` contiene un array con:

```js
{
  n: 1,
  bloque: 'Fundamentos',
  pregunta: '¿Qué es MongoDB?',
  bloques: [
    { tipo: 'texto', contenido: '...' },
    { tipo: 'codigo', contenido: '...' },
    { tipo: 'tabla', columnas: [...], filas: [...] },
    { tipo: 'nota', contenido: '...' },
  ],
  fuente: 'https://www.mongodb.com/docs/...',
  practica: 'db.productos.find()',
}
```

Cada pregunta tiene respuesta, al menos una fuente oficial y, cuando aplica, un comando para probar en la consola.

### 10.2 El quiz

`src/contenido/quiz.js` contiene 15 preguntas con:

- 4 opciones;
- índice de la correcta;
- explicación;
- número de pregunta de teoría relacionada.

El quiz se corrige en el cliente, pero las respuestas viajan desde el servidor para no duplicar contenido. El mejor puntaje se guarda en `localStorage`.

### 10.3 La paleta de la consola

`src/contenido/ejemplos-consola.js` agrupa **31 comandos en 8 grupos**:

- fundamentos;
- consultas;
- operadores;
- actualizaciones;
- borrados;
- agregados básicos;
- errores;
- datos.

Cada comando tiene etiqueta, línea y, opcionalmente, una nota. La consola permite cargarlo con un clic y ejecutarlo con doble clic.

---

## 11. Paso 8 — Frontend

### 11.1 Sistema de diseño

Se crearon dos hojas de estilo:

| Archivo | Contenido |
|---|---|
| `public/css/estilos.css` | Variables de color, tipografía, layout, sidebar, topbar, botones, tarjetas, tablas, código, modales, toasts y responsive general. |
| `public/css/paginas.css` | Estilos específicos de teoría, esquema, datos, consola, consultas, quiz, Atlas y 404. |

Características:

- tema oscuro con acento verde MongoDB;
- tipografía monoespaciada para comandos y datos;
- sin imágenes ni fuentes externas;
- `prefers-reduced-motion`;
- foco visible y etiquetas accesibles;
- menú lateral colapsable en pantallas chicas.

### 11.2 Módulos compartidos

| Archivo | Función |
|---|---|
| `public/js/api.js` | Cliente HTTP, sesión y todas las llamadas a `/api`. |
| `public/js/ui.js` | Toasts, modales de confirmación, tablas, copiar al portapapeles. |
| `public/js/nav.js` | Sidebar, menú móvil e indicador de conexión. |
| `public/js/dom.js` | Helpers de DOM, escape de HTML, formato mongosh y bloques de código. |

`ui.js` implementa el modal de confirmación con palabra escrita (por ejemplo `RECARGAR`) para las operaciones más destructivas.

### 11.3 Páginas

#### Teoría (`index.html` + `teoria.js`)

- Hero con terminal decorativa.
- Búsqueda sin tildes con `normalizar()`.
- Chips por bloque.
- Índice lateral sincronizado con el scroll.
- Tarjetas con respuestas, código, tablas y notas.
- Botón «Probar en la consola» que guarda el comando en `sessionStorage` y navega.

#### Esquema (`esquema.html` + `esquema.js`)

- Estadísticas generales.
- Árbol de colecciones.
- Detalle con campos, ejemplo y BSON.
- Botón para abrir la colección en la consola.
- Botón para copiar el ejemplo JSON.

#### Datos (`semillas.html` + `semillas.js`)

- Conteos reales de 12/6/6.
- Visor de `datos.js` con conteo de líneas.
- Copiar y descargar el archivo.
- Recarga con confirmación por palabra.

#### Consola (`consola.html` + `consola.js`)

- Terminal con salida tipo mongosh.
- Entrada libre, historial con flechas y `Ctrl+L`.
- Paleta de ejemplos.
- Render de informes de escritura.
- Confirmaciones inline.
- Botones para `help`, recargar datos y duplicar `_id`.
- Comando pendiente desde la teoría o el constructor.

#### Consultas (`consultas.html` + `consultas.js`)

- Selector de colección y lógica.
- Condiciones dinámicas con campo, operador, valor y `$not`.
- Vista previa en vivo del comando.
- Presets de consulta.
- Resultados en tabla y metadatos de total/mostrados.
- Botón para abrir la consulta en la consola.

#### Quiz (`quiz.html` + `quiz.js`)

- Pantalla de inicio con mejor puntaje.
- Barra de progreso.
- Opciones A–D, corrección inmediata y explicación.
- Enlace a la pregunta de teoría relacionada.
- Resultado con aciertos, errores, porcentaje y revisión de fallos.
- Atajos numéricos 1–4.

#### Atlas (`atlas.html` + `atlas.js`)

- Estado actual de la conexión (local o Atlas).
- Checklist de 7 pasos persistente.
- Guía paso a paso con cadenas de ejemplo.
- Tabla comparativa local vs M0.
- Acordeón de problemas frecuentes.
- Advertencia de seguridad.

### 11.4 Responsive y accesibilidad

- Sidebar fijo en escritorio; panel deslizante con fondo oscuro en móvil.
- Grillas que pasan a una columna.
- Tablas con scroll horizontal.
- Modales a pantalla completa en móvil.
- `aria-label`, `aria-live`, `aria-expanded` y roles en los componentes interactivos.
- Contraste alto y foco visible.

---

## 12. Paso 9 — Pruebas

Se usaron cuatro niveles de verificación.

### 12.1 Pruebas unitarias

```powershell
npm test
```

Resultado: **32/32**.

Cubren:

- parser de comandos simples y de `db.coleccion.metodo(...)`;
- cadenas `limit` y `sort`;
- `createCollection`;
- `ObjectId`, `ISODate` y JSON5;
- rechazo de operadores peligrosos y JSON malformado;
- validación de nombres;
- constructor de filtros con `$and`, `$or`, `$nor`, `$not`, `$in`, `$nin`;
- conversión de tipos y rechazo de campos/operadores inválidos;
- simulador del servidor: comandos, secuencia de `mongod`, estado real y comandos inválidos.

### 12.2 Verificación de enlaces

```powershell
npm run links
```

Resultado: **93 referencias revisadas, 0 faltantes**.

Revisa:

- `href` y `src` de los 9 HTML;
- enlaces del menú generado por `nav.js`;
- imports relativos entre los 12 módulos JS.

### 12.3 Prueba de humo

Con MongoDB y el servidor corriendo:

```powershell
npm run smoke
```

Resultado: **24/24**.

Incluye:

- estado conectado y base `miTienda`;
- 36 preguntas con respuesta y fuente;
- 15 preguntas de quiz válidas;
- paleta con al menos 20 comandos;
- guía y simulación del servidor;
- esquema con las tres colecciones y BSON;
- metadatos del constructor;
- ejecución real de un filtro;
- `find` por `_id`;
- `use` por sesión;
- `insertOne` con `acknowledged` e `insertedId`;
- `insertMany` con `insertedCount`;
- `deleteMany` con confirmación y borrado;
- `dropDatabase` con confirmación;
- E11000 real;
- `updateOne`;
- `deleteOne` con advertencia de múltiples coincidencias;
- recarga 12/6/6;
- ocho páginas HTML;
- 404 web y 404 JSON.

La prueba recarga las semillas al empezar y al terminar, así que es repetible.

### 12.4 Prueba de interfaz

Se levantó Chrome headless con el protocolo DevTools y se ejecutaron las verificaciones de interfaz:

1. Teoría: 36 tarjetas, búsqueda y filtro por bloque.
2. Consola: `find` real y salida tipo mongosh.
3. Consola: `insertOne`, `drop` con confirmación y E11000.
4. Consola: `help` y limpiar.
5. Quiz: recorrido completo de 15 preguntas.
6. Constructor: productos y clientes.
7. Esquema: detalle y cambio de colección.
8. Datos: conteos y render de `datos.js`.
9. Servidor: paleta de 7 comandos, estado real, `mongod`, `help`, `status`, `clear`, comando inválido y responsive.
10. Atlas: checklist persistente y acordeón.

### 12.5 Validación de sintaxis

Los módulos ES del frontend se copiaron temporalmente a `.mjs` y se validaron con `node --check`. Los 12 módulos pasaron.

### 12.6 Verificación combinada

```powershell
npm run check
```

Ejecuta `npm test` y `npm run links`. Es la verificación rápida antes de un commit.

---

## 13. Paso 10 — Documentación y demo

### 13.1 README

`README.md` reúne:

- qué incluye la app;
- requisitos;
- puesta en marcha local y con Atlas;
- scripts;
- páginas;
- modelo de datos;
- comandos de la consola;
- constructor de consultas;
- API;
- pruebas;
- seguridad;
- solución de problemas;
- recorrido de demo;
- estructura y decisiones de diseño.

### 13.2 Este documento

`Procedimientos.md` explica el proceso de construcción, no solo el resultado. La idea es que sirva como bitácora de aprendizaje.

### 13.3 Guion de demo

1. **Teoría:** buscar `E11000`, mostrar filtros y una respuesta con fuente.
2. **Esquema:** ver `productos`, campos, ejemplo y BSON; cambiar a `pedidos`.
3. **Datos:** mostrar `datos.js` y los conteos; explicar la recarga con confirmación.
4. **Consola:**
   ```js
   use miTienda
   db
   show collections
   db.productos.find({ precio: { $gt: 50 } })
   db.productos.insertOne({ nombre: "Producto demo", precio: 99 })
   ```
   Después, **Probar duplicar _id** para el E11000.
5. **Confirmaciones:** ejecutar `deleteMany` sin confirmar, mostrar el impacto y cancelar.
6. **Consultas:** cargar un preset, ejecutarlo y mostrar el comando generado.
7. **Quiz:** responder algunas preguntas y mostrar la explicación.
8. **Atlas:** recorrer los 7 pasos y el checklist.

---

## 14. Problemas encontrados y soluciones

| Problema | Causa | Solución |
|---|---|---|
| `EJSON` no existía al importarlo de `mongodb` | El driver 7 no lo exporta en la raíz. | `const { BSON } = require('mongodb'); const { EJSON } = BSON;` |
| `drop()` fallaba si la colección no existía | MongoDB devuelve el código 26. | Se captura `26` / `NamespaceNotFound` y se informa que no había nada para borrar. |
| El servidor quedaba colgado si MongoDB estaba apagado | Timeout por defecto demasiado largo. | `serverSelectionTimeoutMS` y `connectTimeoutMS` en 2 segundos. |
| Los cambios del frontend no se veían | Caché estática larga. | `maxAge: 0` en `express.static`. |
| `datos.js` no servía para Node y mongosh a la vez | Entornos distintos. | Detección de `db` y `print`, y exportación condicional. |
| El `_id` duplicado no reproducía el TP | Los productos usaban `ObjectId`. | `_id` numérico 1–12 y demo con `_id: 10`. |
| La consola podía ejecutar código arbitrario | Un `eval` sería peligroso. | Parser con lista blanca y AST. |
| `GET /404.html` devuelve 200 | Es un archivo estático existente. | Es esperado; una ruta desconocida sí devuelve 404 mediante `server.js`. |
| `npm run seed` depende de mongosh | No siempre está instalado. | Alternativa: botón **Recargar datos de ejemplo** en la app. |

---

## 15. Verificación final

Antes de dar el proyecto por terminado se comprobó:

- [x] `npm install` sin errores.
- [x] `npm run db` levanta MongoDB local en `127.0.0.1:27017`.
- [x] `npm start` sirve la app en `http://127.0.0.1:3000`.
- [x] `npm run seed` carga 12 productos, 6 clientes y 6 pedidos.
- [x] Las ocho páginas responden 200.
- [x] El indicador de conexión muestra MongoDB 9.0.8 local.
- [x] Las 36 preguntas tienen respuesta y fuente.
- [x] El quiz tiene 15 preguntas y se completa de principio a fin.
- [x] La consola ejecuta `use`, `db`, `show dbs`, `show collections`, `createCollection`, `insertOne`, `insertMany`, `find`, `findOne`, `countDocuments`, `deleteOne`, `deleteMany`, `updateOne`, `updateMany`, `drop`, `dropDatabase`, `load` y `help`.
- [x] La página **Servidor** simula `mongod`, muestra el estado real y no ejecuta procesos.
- [x] `insertOne` muestra `acknowledged` e `insertedId`.
- [x] El duplicado de `_id` devuelve E11000 real.
- [x] Las operaciones destructivas piden confirmación.
- [x] El constructor ejecuta filtros con operadores y lógicos.
- [x] `npm test` → 32/32.
- [x] `npm run links` → 93 referencias, 0 faltantes.
- [x] `npm run smoke` → 24/24.
- [x] Prueba de interfaz en Chrome verificada, incluida la página **Servidor**.
- [x] Las semillas quedan en 12/6/6.
- [x] `README.md` y `Procedimientos.md` están completos.
- [x] `.env` está en `.gitignore`.
- [x] La app escucha en `127.0.0.1` por defecto.

---

## 16. Mejoras posibles

Ideas para una próxima versión, fuera del alcance del TP:

- **Autenticación y usuarios** para poder publicar la app sin riesgo.
- **Historial persistente** de comandos por usuario.
- **Más operadores** de agregación (`$lookup`, `$group`, `$match`) y una página de pipelines.
- **Exportar resultados** a JSON o CSV.
- **Modo claro/oscuro** configurable.
- **Tests end-to-end** integrados en `npm test` en lugar de un script aparte.
- **Docker Compose** con MongoDB y la app para evitar instalaciones manuales.
- **Editor con resaltado de sintaxis** en la consola.
- **Internacionalización** (español/inglés).

---

## Conclusión

MongoAprende se construyó en capas: primero la configuración y la conexión, después el motor de consola, luego los datos y la API, y finalmente el frontend y las pruebas. Esa separación permitió probar cada parte de forma aislada y explicar con claridad qué hace cada archivo.

El resultado es una app que no solo muestra teoría: ejecuta MongoDB de verdad, muestra los informes reales del driver, reproduce errores reales y obliga a confirmar las operaciones destructivas. Eso la convierte en una herramienta útil para estudiar el TP y para demostrarlo en vivo.
