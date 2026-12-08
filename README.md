# MongoAprende

Aplicación web educativa para aprender MongoDB ejecutando comandos reales. Reúne las **36 preguntas del TP de Bases de Datos**, una **consola interactiva** contra una base real, un **simulador del arranque de `mongod`**, un **esquema vivo**, un **constructor de consultas**, un **quiz de 15 preguntas** y una **guía para MongoDB Atlas M0**.

No usa frameworks de frontend ni Mongoose: el backend es Node.js + Express con el **driver oficial `mongodb`**, y el frontend es HTML, CSS y JavaScript puro.

---

## Índice

- [Qué incluye](#qué-incluye)
- [Requisitos](#requisitos)
- [Puesta en marcha rápida](#puesta-en-marcha-rápida)
- [Scripts disponibles](#scripts-disponibles)
- [Las ocho páginas](#las-ocho-páginas)
- [Modelo de datos](#modelo-de-datos)
- [La consola](#la-consola)
- [Constructor de consultas](#constructor-de-consultas)
- [API HTTP](#api-http)
- [Pruebas](#pruebas)
- [MongoDB Atlas M0](#mongodb-atlas-m0)
- [Seguridad](#seguridad)
- [Solución de problemas](#solución-de-problemas)
- [Recorrido de demostración](#recorrido-de-demostración)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Decisiones de diseño](#decisiones-de-diseño)
- [Créditos y fuentes](#créditos-y-fuentes)

---

## Qué incluye

| Módulo | Descripción |
|---|---|
| **Teoría** | Las 36 preguntas del TP, con respuesta, ejemplos, tablas, notas y fuente oficial. Búsqueda sin acentos y filtro por bloque. |
| **Esquema** | Árbol `miTienda → colecciones → campos` armado en vivo desde la base. Muestra tipos inferidos, documento de ejemplo y sus bytes BSON. |
| **Datos** | Visor de `datos.js`, conteos reales y botón para recargar las semillas con confirmación. |
| **Servidor** | Simulador didáctico del arranque de `mongod`: reproducen la salida típica, muestra el estado real de la conexión y guía los pasos para levantar MongoDB. **No inicia procesos.** |
| **Consola** | Comandos reales de MongoDB con salida estilo `mongosh`, informes de escritura, errores reales (incluido E11000) y confirmaciones para operaciones destructivas. |
| **Consultas** | Constructor visual con `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$nin`, `$exists`, `$not`, `$and`, `$or` y `$nor`. |
| **Quiz** | 15 preguntas de opción múltiple, corrección inmediata, explicación, enlace a la teoría y mejor puntaje guardado en el navegador. |
| **Atlas** | Guía paso a paso para crear un cluster M0 gratuito, checklist persistente, comparación local vs nube y solución de problemas. |

La app está pensada para una demo local con **MongoDB 9.0** y también funciona apuntando a **MongoDB Atlas** cambiando una sola variable de entorno.

---

## Requisitos

| Componente | Versión recomendada | Notas |
|---|---|---|
| Node.js | **20.19 o superior** | El driver `mongodb` 7 exige `>=20.19.0`. Probado con Node 26.13.0. |
| npm | 10 o superior | Viene con Node. |
| MongoDB Server | 6.0 o superior | Probado con **9.0.8**. Puede ser local o Atlas. |
| mongosh | Opcional | Ya no hace falta para `npm run seed`; solo para `npm run seed:mongosh` o para cargar `datos.js` a mano. |

> En Windows, si `mongod` no está en el `PATH`, definí `MONGOD_BIN` con la ruta completa al ejecutable. Por ejemplo:
> `C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe`.

---

## Puesta en marcha rápida

Requisitos: **Node.js 20.19+** y **MongoDB 6.0+** (local, Docker o Atlas).

```powershell
npm run setup   # instala dependencias, crea .env y verifica MongoDB
npm run up      # levanta MongoDB, carga datos si hace falta y arranca la web
```

Abrí **http://127.0.0.1:3000**.

`npm run up` reutiliza un MongoDB que ya esté corriendo y lo apaga al salir solo si lo inició él. Para recargar los datos de ejemplo: `npm run up -- --reseed`.

> ¿No tenés MongoDB? Usá Docker (`docker compose up -d mongo`) o Atlas.
> La guía completa, paso a paso y con solución de problemas, está en **[arranque.md](Documentos/arranque.md)**.

### Arranque manual (tres terminales)

```powershell
npm run db      # Terminal 1: MongoDB local en 127.0.0.1:27017
npm run seed    # Terminal 2: datos de ejemplo (12/6/6)
npm start       # Terminal 3: web en http://127.0.0.1:3000
```

Para desarrollo con recarga automática del servidor: `npm run dev`.

### Puesta en marcha con Atlas

1. Creá un cluster M0 siguiendo la página **Atlas** de la app o la [guía oficial](https://www.mongodb.com/docs/atlas/tutorial/deploy-free-tier-cluster/).
2. Copiá la cadena `mongodb+srv://…` y agregá `/miTienda` antes del `?`.
3. Editá `.env`:

```env
MONGODB_URI=mongodb+srv://USUARIO:PASSWORD@cluster0.xxxxx.mongodb.net/miTienda?retryWrites=true&w=majority
MONGODB_DB=miTienda
```

4. Reiniciá `npm start` y recargá los datos desde **Datos**. El indicador de conexión debe mostrar **Atlas (nube)**.

---

## Scripts disponibles

| Comando | Qué hace |
|---|---|
| `npm run setup` | Verifica Node, instala dependencias, crea `.env` y detecta MongoDB. |
| `npm run up` | Levanta MongoDB, carga datos si hace falta y arranca la web. `-- --reseed` recarga los datos. |
| `npm start` | Inicia el servidor Express en `http://127.0.0.1:3000`. |
| `npm run dev` | Igual que `start`, pero con `node --watch`. |
| `npm run db` | Levanta un `mongod` local usando `./data`. |
| `npm run seed` | Carga `datos.js` en `miTienda` con el driver oficial (sin `mongosh`). |
| `npm run seed:mongosh` | Alternativa con `mongosh`, si lo tenés instalado. |
| `npm test` | Pruebas unitarias del parser, el constructor de filtros y el simulador del servidor (32 tests). |
| `npm run links` | Verifica enlaces y recursos internos del frontend. |
| `npm run check` | Ejecuta `npm test` y `npm run links`. |
| `npm run smoke` | 20 pruebas de humo contra la app y MongoDB reales. Requiere `npm run up` (o `npm run db` + `npm start`). |

`npm run smoke` recarga las semillas antes y después de ejecutarse, así que deja la base en **12 productos / 6 clientes / 6 pedidos**.

---

## Las ocho páginas

| Página | Archivo | Para qué sirve |
|---|---|---|
| Teoría | `index.html` (raíz) | Las 36 preguntas, búsqueda, filtros y botón «Probar en la consola». |
| Esquema | `public/esquema.html` | Árbol de la base, campos inferidos, ejemplo y BSON. |
| Datos | `public/semillas.html` | Código de `datos.js`, conteos y recarga de semillas. |
| Servidor | `public/servidor.html` | Simulador del arranque de `mongod`, estado real y pasos para conectarse. |
| Consola | `public/consola.html` | Terminal interactiva con historial y paleta de ejemplos. |
| Consultas | `public/consultas.html` | Constructor visual de filtros y ejecución real. |
| Quiz | `public/quiz.html` | Autoevaluación de 15 preguntas. |
| Atlas | `public/atlas.html` | Guía M0, checklist y problemas frecuentes. |

Además hay una página `404.html` para rutas inexistentes.

### Navegación y estado

- El menú lateral se genera desde `public/js/nav.js` en todas las páginas.
- El indicador de conexión consulta `/api/estado` al cargar y cada 30 segundos. Al hacer clic muestra host, base, versión y latencia.
- En pantallas chicas el menú se convierte en un panel deslizante.
- La base de la consola se recuerda por pestaña mediante el header `X-Sesion`.
- El quiz y el checklist de Atlas usan `localStorage`; el comando pendiente para la consola usa `sessionStorage`.

---

## Modelo de datos

La base principal de la demo es **`miTienda`**. Se crea de forma diferida: existe cuando tiene al menos un documento.

### `productos` — 12 documentos, `_id` numérico

| Campo | Tipo | Ejemplo |
|---|---|---|
| `_id` | number | `1` … `12` |
| `nombre` | string | `"Monitor 24 pulgadas"` |
| `precio` | number | `150` |
| `categoria` | string | `"Monitores"` |
| `stock` | number | `8` |

Categorías: `Monitores`, `Periféricos`, `Audio`, `Almacenamiento`, `Accesorios`.

> El `_id` numérico es intencional: permite reproducir el error de clave duplicada del TP con `_id: 10` y hace las consultas más legibles.

### `clientes` — 6 documentos, `_id` con `ObjectId`

| Campo | Tipo | Ejemplo |
|---|---|---|
| `_id` | ObjectId | `ObjectId('650000000000000000000101')` |
| `nombre` | string | `"Ana Pérez"` |
| `email` | string | `"ana@example.com"` |
| `ciudad` | string | `"Buenos Aires"` |

### `pedidos` — 6 documentos, `_id` con `ObjectId`

| Campo | Tipo | Ejemplo |
|---|---|---|
| `_id` | ObjectId | `ObjectId('650000000000000000000201')` |
| `clienteId` | ObjectId | Referencia a `clientes._id` |
| `items` | array de objetos | `[{ productoId, nombre, cantidad, precio }]` |
| `total` | number | Calculado al generar los datos |
| `fecha` | Date | `ISODate('2025-03-15T10:00:00.000Z')` |

Los pedidos usan **documentos embebidos** para los ítems: una decisión típica de modelado NoSQL para datos que se leen juntos.

### `datos.js` en dos modos

El archivo funciona con `require()` desde Node y con `load("datos.js")` desde mongosh:

```js
const esMongosh = typeof db !== 'undefined' && typeof print === 'function';
```

- **Node:** exporta `{ productos, clientes, pedidos }` y `src/semillas.js` los inserta.
- **mongosh:** detecta `db`, hace `getSiblingDB('miTienda')`, elimina y recrea las tres colecciones.

Los `ObjectId` son estables (`65000000000000000000` + número), así que las consultas de la teoría siempre encuentran los mismos documentos.

---

## La consola

La consola **no ejecuta JavaScript arbitrario**. Un parser convierte la línea en un AST y el ejecutor solo permite operaciones de una lista blanca. Esto evita que alguien ejecute código del servidor, pero sigue siendo una consola real contra MongoDB.

### Comandos soportados

```text
use <base>                       Cambia la base actual de la sesión
db                               Muestra la base actual
show dbs                         Lista las bases de datos
show collections                 Lista las colecciones de la base actual
db.createCollection("nombre")    Crea una colección
db.<col>.insertOne({...})        Inserta un documento
db.<col>.insertMany([...])       Inserta varios documentos
db.<col>.find(filtro?, proy?)    Muestra hasta 50 documentos
db.<col>.findOne(filtro?, proy?) Muestra un documento
db.<col>.countDocuments(filtro?) Cuenta documentos
db.<col>.deleteOne(filtro)       Elimina el primero que coincide
db.<col>.deleteMany(filtro)      Elimina todos los que coinciden
db.<col>.updateOne(filtro, upd)  Modifica el primero que coincide
db.<col>.updateMany(filtro, upd) Modifica todos los que coinciden
db.<col>.drop()                  Elimina la colección
db.dropDatabase()                Elimina la base actual
load("datos.js")                 Recarga los datos de ejemplo
help                             Muestra la ayuda
```

También acepta cadenas en `find()`:

```js
db.productos.find({ categoria: 'Audio' }).sort({ precio: -1 }).limit(5)
```

### Detalles didácticos

- **Salida estilo mongosh:** `ObjectId('…')`, `ISODate('…')`, objetos multilínea.
- **Informes de escritura:** `insertOne` e `insertMany` muestran `acknowledged`, `insertedId` / `insertedIds` e `insertedCount`.
- **`updateOne` / `updateMany`:** muestran `matchedCount`, `modifiedCount` y el documento resultante en `updateOne`.
- **`deleteOne`:** avisa si el filtro coincidía con varios documentos pero solo borró uno.
- **E11000 real:** el botón **Probar duplicar _id** inserta un `_id` existente y devuelve el error verdadero de MongoDB, con `keyValue` y código `11000`.
- **Confirmaciones:** `deleteMany`, `updateMany`, `drop`, `dropDatabase` y `load("datos.js")` piden confirmación antes de ejecutarse. La interfaz muestra el impacto estimado.
- **Límites:** `find` muestra hasta 50 documentos; `insertMany` acepta hasta 100; el timeout de comandos es de 5 segundos.
- **Sesión:** `use` cambia la base solo para la pestaña actual (header `X-Sesion`). Las sesiones vencen a las 2 horas.
- **Seguridad del parser:** bloquea `$where`, `$function`, `$accumulator`, `__proto__`, `constructor` y `prototype`; valida nombres de base y colección; no permite tocar `admin`, `local` ni `config`.

### Paleta de ejemplos

La consola incluye **8 grupos y 31 comandos** listos para probar, agrupados por tema: fundamentos, consultas, operadores, actualizaciones, borrados, agregados básicos, errores y datos. Un clic carga el comando; doble clic lo ejecuta.

### Atajos

| Tecla | Acción |
|---|---|
| `Enter` | Ejecutar |
| `↑` / `↓` | Recorrer el historial |
| `Escape` | Limpiar la entrada |
| `Ctrl` + `L` | Limpiar la pantalla |

---

## El simulador del servidor

La página **Servidor** es una terminal **didáctica**: reproduce el arranque de `mongod`, pero **no inicia ni detiene procesos reales**. Sirve para entender qué ocurre antes de usar la consola y para saber cómo levantar MongoDB cuando la app está desconectada.

### Comandos

```text
mongod      reproduce el arranque y explica el resultado
status      muestra el estado real de la conexión
connect     vuelve a consultar la conexión real
version     muestra la versión real o la de referencia
dbpath      muestra la carpeta data/ del proyecto
help        lista los comandos y aclara que es una simulación
clear       limpia la pantalla
```

Después de `mongod`, la página consulta `/api/estado` y muestra:

- **CONECTADO** si hay un MongoDB real escuchando; además indica base, host, versión y latencia.
- **SIN CONEXIÓN** si no hay nada corriendo; en ese caso muestra los pasos para levantarlo con `npm run up`, `npm run db`, Docker o Atlas.

> La simulación nunca engaña: el badge de conexión refleja el estado real de la app. Si MongoDB no está corriendo, la Consola tampoco va a funcionar.

### Cómo levantar MongoDB de verdad

1. Abrí una terminal del sistema en la carpeta del proyecto.
2. Ejecutá `npm run up` (levanta MongoDB y la web) o `npm run db` y después `npm start`.
3. Volvé a **Servidor** y ejecutá `connect`, o recargá la página.
4. Usá **Consola** con `use miTienda`.

Si no tenés MongoDB instalado, usá `docker compose up -d mongo` o configurá Atlas en `.env`.

---

## Constructor de consultas

La página **Consultas** trabaja siempre sobre `miTienda`.

1. Elegí una colección.
2. Agregá hasta 10 condiciones con campo, operador y valor.
3. Combiná con `$and`, `$or` o `$nor`.
4. Podés negar una condición con `$not`.
5. Ejecutá: la app muestra el total real, los documentos y el comando equivalente para `mongosh`.

Operadores disponibles: `$eq`, `$ne`, `$gt`, `$gte`, `$lt`, `$lte`, `$in`, `$nin`, `$exists`.

Los valores se convierten según el tipo inferido del campo (número, texto, booleano, fecha). Los campos y operadores se validan contra el esquema real antes de ejecutar. El límite de resultados es configurable entre 1 y 50.

---

## API HTTP

Todas las respuestas son JSON. Los errores incluyen `ok: false` y un objeto `error`.

| Método | Ruta | Cuerpo / notas |
|---|---|---|
| `GET` | `/api/estado` | Estado de la conexión, base, host, versión y latencia. |
| `GET` | `/api/preguntas` | Las 36 preguntas con bloques y fuentes. |
| `GET` | `/api/quiz` | Las 15 preguntas del quiz. |
| `GET` | `/api/consola/ejemplos` | Grupos y comandos de la paleta. |
| `GET` | `/api/consola/sesion` | Base actual de la sesión (`X-Sesion`). |
| `GET` | `/api/servidor/guia` | Comandos, pasos y advertencia del simulador del servidor. |
| `POST` | `/api/servidor/simular` | `{ "linea": "mongod" }`. Simula el arranque; no ejecuta procesos. |
| `POST` | `/api/consola` | `{ "linea": "...", "confirmar": false }`. |
| `POST` | `/api/demo/duplicar-id` | Fuerza un E11000 real con `_id: 10`. |
| `GET` | `/api/esquema` | Colecciones, campos, ejemplo y BSON. |
| `GET` | `/api/consultas/meta` | Colecciones, campos, operadores y lógicas. |
| `POST` | `/api/consultas/ejecutar` | `{ coleccion, condiciones, logica, limite }`. |
| `GET` | `/api/semillas/archivo` | Código fuente de `datos.js`. |
| `POST` | `/api/semillas/recargar` | Requiere `{ "confirmar": true }`. |
| `GET` | `/api/colecciones` | Nombres de colecciones de `miTienda`. |

Ejemplo con `curl`:

```bash
curl -X POST http://127.0.0.1:3000/api/consola \
  -H "Content-Type: application/json" \
  -H "X-Sesion: demo" \
  -d "{\"linea\":\"db.productos.find({ precio: { $gt: 50 } })\",\"confirmar\":false}"
```

### Formato de las respuestas de la consola

Una operación exitosa devuelve, entre otros campos:

```json
{
  "ok": true,
  "comando": "db.productos.insertOne({ nombre: \"Prueba\" })",
  "dbActual": "miTienda",
  "texto": "{ acknowledged: true, insertedId: ObjectId('...') }",
  "resultado": { "acknowledged": true, "insertedId": { "$oid": "..." } },
  "informe": { "acknowledged": true, "insertedId": { "$oid": "..." } }
}
```

Una operación destructiva sin confirmar devuelve `ok: false`, `requiereConfirmacion: true`, `accion`, `impacto` y `advertencia`. La interfaz muestra el impacto y reenvía la misma línea con `confirmar: true`.

Los `ObjectId` y las fechas viajan como **EJSON** (`{ "$oid": "..." }`, `{ "$date": "..." }`).

---

## Pruebas

### Unitarias

```powershell
npm test
```

Cubren el parser de comandos, el constructor de filtros y el simulador del servidor: **32/32**.

- Comandos simples, `db.coleccion.metodo(...)`, cadenas `limit`/`sort`, `createCollection`.
- `ObjectId`, `ISODate`, JSON5, rechazo de JSON malformado.
- Validación de nombres y operadores peligrosos.
- Filtros con `$and`, `$or`, `$nor`, `$not`, `$in`, `$nin` y conversión de tipos.

### Enlaces internos

```powershell
npm run links
```

Revisa `href`, `src`, enlaces del menú e imports entre módulos: **93 referencias, 0 faltantes**.

### Humo contra la app real

Con MongoDB y el servidor corriendo:

```powershell
npm run smoke
```

**24/24** pruebas: estado, contenido, esquema, consultas, consola, simulador del servidor, `use`, `insertOne`, `insertMany`, confirmaciones, `dropDatabase`, E11000, `updateOne`, `deleteOne` con múltiples coincidencias, recarga de semillas, páginas y 404.

### Interfaz en navegador

Se verificó con Chrome headless y el protocolo DevTools. Casos cubiertos:

- Teoría: 36 tarjetas, búsqueda y filtros.
- Consola: `find`, `insertOne`, `drop` con confirmación, E11000, `help` y limpiar.
- Quiz: recorrido completo de las 15 preguntas.
- Constructor: productos y clientes.
- Esquema: detalle y cambio de colección.
- Datos: conteos y render de `datos.js`.
- Servidor: paleta, estado real, `mongod`, `help`, `status`, `clear`, comando inválido y responsive.
- Atlas: checklist persistente y acordeón.

### Todo junto

```powershell
npm run check
```

---

## MongoDB Atlas M0

La página **Atlas** de la app contiene la guía completa. Resumen:

1. Crear cuenta en [cloud.mongodb.com](https://cloud.mongodb.com).
2. Crear un cluster **M0 Free** (no requiere tarjeta).
3. Crear un usuario de base de datos en **Database Access**.
4. Habilitar la IP en **Network Access**.
5. Copiar la cadena `mongodb+srv://…` desde **Connect → Drivers**.
6. Configurar `MONGODB_URI` en `.env` y reiniciar.
7. Recargar los datos desde **Datos** y verificar el indicador de conexión.

El plan M0 incluye 512 MB, puede pausarse por inactividad y no está pensado para producción. La app detecta si la URI es de Atlas y lo muestra en la interfaz.

---

## Seguridad

> **Importante:** esta app es una herramienta educativa y **no tiene autenticación**. La consola puede borrar bases de datos.

- Por defecto escucha en `127.0.0.1`, no en `0.0.0.0`. No la expongas a internet tal como está.
- El parser no ejecuta JavaScript: solo interpreta un subconjunto de comandos.
- La página **Servidor** es una simulación: no recibe ni ejecuta comandos del sistema operativo; solo devuelve texto didáctico y consulta `/api/estado`.
- Están bloqueados `$where`, `$function`, `$accumulator` y las claves `__proto__`, `constructor`, `prototype`.
- No se puede usar `admin`, `local` ni `config` desde la consola.
- `.env` está en `.gitignore`; no lo subas a un repositorio.
- Para Atlas, usá una contraseña fuerte y limitá las IPs permitidas. Evitá `0.0.0.0/0` salvo en una prueba temporal.
- Si querés publicar la app, agregá autenticación, HTTPS, límites de tasa y un usuario de MongoDB con permisos mínimos.

---

## Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| `ECONNREFUSED 127.0.0.1:27017` | MongoDB no está corriendo. | Ejecutá `npm run db` en otra terminal. |
| `EADDRINUSE` al arrancar | El puerto 3000 está ocupado. | `$env:PORT=3001; npm start` en PowerShell, o `PORT=3001 npm start` en bash. |
| «No se encontró el ejecutable mongod» | MongoDB no está en el `PATH`. | Instalá MongoDB Community o definí `MONGOD_BIN` con la ruta completa. |
| `npm run seed` falla | MongoDB no está corriendo. | Levantalo con `npm run up` o `npm run db`. Ya no hace falta `mongosh`. |
| La app dice «Sin conexión» | URI incorrecta o Atlas pausado. | Revisá `.env`, la IP permitida y reanudá el cluster. |
| «Authentication failed» / «bad auth» | Usuario o contraseña incorrectos. | Revisá Database Access y codificá caracteres especiales en la URL. |
| «IP … is not allowed» | IP no habilitada en Atlas. | Agregala en **Network Access**. |
| «ENOTFOUND» / «querySrv» | DNS o cluster pausado. | Revisá internet, DNS y el estado del cluster. |
| E11000 al insertar | `_id` duplicado. | Es el comportamiento esperado; usá otro `_id` o dejá que MongoDB lo genere. |
| Los cambios del frontend no aparecen | Caché del navegador. | Recargá con `Ctrl` + `F5`; el servidor sirve sin caché larga. |
| La consola no cambia de base | Sesión vieja o pestaña distinta. | `use miTienda` de nuevo; cada pestaña tiene su propia sesión. |
| El esquema no muestra una colección vacía | MongoDB crea colecciones de forma diferida. | Insertá al menos un documento o usá `createCollection`. |
| La terminal del servidor dice «SIN CONEXIÓN» | La simulación no inicia procesos; MongoDB no está corriendo. | Ejecutá `npm run up` o `npm run db` en una terminal y después `connect` en la página Servidor. |

---

## Recorrido de demostración

Una demo de 5 a 8 minutos:

1. **Teoría:** abrí la app, buscá `E11000` y mostrá cómo el filtro encuentra la pregunta. Probá el chip de un bloque.
2. **Esquema:** seleccioná `productos`, mostrá campos, ejemplo y BSON. Cambiá a `pedidos` para ver documentos embebidos.
3. **Datos:** mostrá `datos.js`, los conteos 12/6/6 y el botón de recarga con su confirmación.
4. **Servidor:** escribí `mongod`, mostrá la salida simulada y el badge **CONECTADO**; después ejecutá `help` y `status`.
5. **Consola:**
   ```js
   use miTienda
   db
   show collections
   db.productos.find({ precio: { $gt: 50 } })
   db.productos.insertOne({ nombre: "Producto demo", precio: 99 })
   ```
   Después usá **Probar duplicar _id** para mostrar el E11000 real.
6. **Confirmaciones:** ejecutá `db.productos.deleteMany({ categoria: "Audio" })` sin confirmar, mostrá el impacto y cancelá.
7. **Consultas:** cargá el preset «Precio ≥ 50 y stock > 0», ejecutalo y mostrá el comando `mongosh` generado.
8. **Quiz:** completá algunas preguntas y mostrá la explicación y el enlace a la teoría.
9. **Atlas:** recorré los 7 pasos y el checklist; explicá local vs nube.

---

## Estructura del proyecto

```text
AppMongoDB/
├─ server.js                 # Express, estáticos, 404 y manejo de errores
├─ datos.js                  # Semillas duales: Node y mongosh
├─ package.json
├─ .env.example
├─ docker-compose.yml        # MongoDB opcional para quienes usan Docker
├─ index.html                # Teoría: página principal servida por Express
├─ README.md
├─ Documentos/
│  ├─ arranque.md            # Guía paso a paso para levantar la app
│  ├─ Procedimientos.md      # Cómo se construyó la app, paso a paso
│  ├─ Preguntas.md           # Enunciado original del TP
│  ├─ Plan_Definitivo.md
│  └─ Plan_Prompt_App_MongoAprende.md
├─ public/
│  ├─ esquema.html
│  ├─ semillas.html
│  ├─ servidor.html
│  ├─ consola.html
│  ├─ consultas.html
│  ├─ quiz.html
│  ├─ atlas.html
│  ├─ 404.html
│  ├─ css/
│  │  ├─ estilos.css         # Tema, layout y componentes
│  │  └─ paginas.css         # Estilos específicos y responsive
│  └─ js/
│     ├─ api.js              # Cliente HTTP
│     ├─ ui.js               # Toasts, modales, tablas, copiar
│     ├─ nav.js              # Menú y estado de conexión
│     ├─ dom.js              # Helpers de DOM y formato mongosh
│     ├─ teoria.js
│     ├─ esquema.js
│     ├─ semillas.js
│     ├─ servidor.js
│     ├─ consola.js
│     ├─ consultas.js
│     ├─ quiz.js
│     └─ atlas.js
├─ src/
│  ├─ config.js              # Variables de entorno y límites
│  ├─ db.js                  # MongoClient único, estado y ayuda de conexión
│  ├─ rutas.js               # Endpoints /api
│  ├─ semillas.js            # Recarga de datos
│  ├─ esquema.js             # Inferencia de esquema y BSON
│  ├─ consultas.js           # Constructor de filtros
│  ├─ servidor-simulador.js  # Simulador del arranque de mongod
│  ├─ util/tipos.js          # Inferencia y coerción de tipos
│  ├─ consola/
│  │  ├─ parser.js           # Texto → AST seguro
│  │  ├─ ejecutor.js         # AST → operaciones reales
│  │  ├─ sesion.js           # Base actual por sesión
│  │  └─ formato.js          # Salida mongosh y EJSON
│  └─ contenido/
│     ├─ preguntas.js        # 36 preguntas
│     ├─ quiz.js             # 15 preguntas
│     ├─ ejemplos-consola.js # 8 grupos / 31 comandos
│     └─ servidor-simulador.js # Comandos, pasos y textos del simulador
├─ scripts/
│  ├─ setup.js               # npm run setup
│  ├─ levantar.js            # npm run up
│  ├─ sembrar.js             # npm run seed (driver, sin mongosh)
│  ├─ iniciar-db.js          # npm run db
│  ├─ comun.js               # Detección de mongod y espera de puertos
│  ├─ smoke.js
│  └─ verificar-enlaces.js
└─ tests/
   ├─ parser.test.js
   ├─ consultas.test.js
   └─ servidor-simulador.test.js
```

---

## Decisiones de diseño

- **Driver oficial, no Mongoose.** El TP pide ver informes reales (`acknowledged`, `insertedId`, `matchedCount`), y Mongoose los esconde.
- **CommonJS en el backend.** Permite que `datos.js` funcione con `require()` y con `load()` de mongosh sin duplicar el archivo.
- **Parser con lista blanca.** Se evita `eval` y se mantiene la consola didáctica y acotada.
- **`use` por sesión.** Cada pestaña puede practicar `use miBase` sin afectar a las demás ni a las páginas de esquema/consultas, que siguen fijas en `miTienda`.
- **Productos con `_id` numérico.** Reproduce el ejemplo de duplicado del TP y hace las consultas más claras.
- **Contenido en módulos JS.** Las 36 preguntas, el quiz y los ejemplos se cargan con `require()` y se cachean; no hay que parsear JSON a mano.
- **Simulación, no control de procesos.** La página Servidor reproduce el arranque de `mongod` sin lanzar procesos: es segura para una demo y no depende de permisos del sistema. El estado que muestra es el real de `/api/estado`.
- **Sin dependencias de frontend.** Todo el CSS y el JavaScript son propios; la app funciona offline salvo los enlaces externos de las fuentes.
- **Confirmaciones explícitas.** Las operaciones destructivas muestran el impacto antes de ejecutarse, algo importante en una herramienta sin autenticación.

---

## Créditos y fuentes

- Enunciado del TP: `Documentos/Preguntas.md`.
- Documentación oficial de MongoDB: [mongodb.com/docs](https://www.mongodb.com/docs/).
- Driver de Node.js: [mongodb.com/docs/drivers/node](https://www.mongodb.com/docs/drivers/node/).
- MongoDB Atlas: [mongodb.com/docs/atlas](https://www.mongodb.com/docs/atlas/).
- Cada pregunta de la teoría incluye su fuente oficial al pie.

---

Hecho para el TP de **Bases de Datos**. Si algo no arranca, la sección [Solución de problemas](#solución-de-problemas) cubre los casos más comunes.
