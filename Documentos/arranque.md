# Cómo arrancar MongoAprende

Guía para descargar el proyecto, levantarlo y probarlo en pocos minutos.
Funciona en **Windows, macOS y Linux**. Los comandos están en PowerShell
(Windows); donde cambia algo, se indica la versión para bash.

---

## Descargar el proyecto

Elegí una opción:

```powershell
# Con Git
git clone <URL-del-repositorio>
cd Tp-MongoDB-main
```

O descargá el ZIP desde la página del repositorio, descomprimilo y abrí una
terminal dentro de la carpeta `Tp-MongoDB-main`.

> Todos los comandos de esta guía se ejecutan desde esa carpeta.

---

## Camino rápido (recomendado)

Requisitos: **Node.js 20.19 o superior** y **MongoDB 6.0 o superior** instalado.

```powershell
# 1. Entrá a la carpeta del proyecto
cd Tp-MongoDB-main

# 2. Prepara todo: instala dependencias, crea .env y verifica MongoDB
npm run setup

# 3. Levanta MongoDB, carga los datos y arranca la web
npm run up
```

Abrí en el navegador:

**http://127.0.0.1:3000**

Para detener todo: `Ctrl` + `C` en esa misma terminal.

> `npm run up` hace las tres cosas: inicia MongoDB local si hace falta,
> carga los datos de ejemplo solo si la base está vacía y arranca el servidor.
> Si MongoDB ya estaba corriendo, lo reutiliza y no lo apaga al salir.

---

## Si no tenés MongoDB instalado

Elegí una de estas dos alternativas.

### Opción A — Docker (no requiere instalar MongoDB)

Requisitos: [Docker Desktop](https://www.docker.com/products/docker-desktop/) con
`docker compose` disponible.

```powershell
docker compose up -d mongo
npm run setup
npm run up
```

El contenedor escucha solo en `127.0.0.1:27017` y guarda los datos en un volumen.
Para apagarlo cuando termines: `docker compose down`.

### Opción B — MongoDB Atlas (gratis, en la nube)

1. Creá un cluster **M0 Free** en [cloud.mongodb.com](https://cloud.mongodb.com).
2. Creá un usuario de base de datos en **Database Access**.
3. Habilitá tu IP en **Network Access**.
4. Copiá la cadena `mongodb+srv://…` desde **Connect → Drivers**.
5. Editá `.env` (crealo con `npm run setup` si todavía no existe):

```env
MONGODB_URI=mongodb+srv://USUARIO:PASSWORD@cluster0.xxxxx.mongodb.net/miTienda?retryWrites=true&w=majority
MONGODB_DB=miTienda
```

6. Ejecutá:

```powershell
npm run up
```

`npm run up` detecta que la URI es de Atlas y no intenta iniciar MongoDB local.

---

## Requisitos

| Componente | Versión mínima | Cómo verificar |
|---|---|---|
| Node.js | 20.19 | `node -v` |
| npm | 10 | `npm -v` |
| MongoDB Server | 6.0 | `mongod --version` |
| mongosh | opcional | `mongosh --version` |

- `npm run setup` avisa si la versión de Node es vieja.
- `mongosh` **ya no es necesario**: `npm run seed` carga los datos con el driver
  oficial de Node. Solo se usa si querés ejecutar `datos.js` a mano con
  `npm run seed:mongosh`.
- Si `mongod` no está en el `PATH`, definí `MONGOD_BIN` con la ruta completa:

```powershell
$env:MONGOD_BIN = "C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe"
npm run up
```

---

## Qué hace cada comando

| Comando | Qué hace |
|---|---|
| `npm run setup` | Verifica Node, instala dependencias si faltan, crea `.env` desde `.env.example` y detecta MongoDB. Se puede ejecutar varias veces. |
| `npm run up` | Arranca MongoDB local si no está corriendo, carga datos si la base está vacía y levanta la web. |
| `npm run up -- --reseed` | Igual que `up`, pero **borra y recarga** los datos de ejemplo (12/6/6). |
| `npm run seed` | Carga o recarga los datos usando el driver (no necesita `mongosh`). |
| `npm start` | Solo arranca la web. Requiere MongoDB ya corriendo. |
| `npm run dev` | Como `start`, pero reinicia el servidor al guardar cambios. |
| `npm run db` | Solo levanta MongoDB local usando la carpeta `./data`. |
| `npm test` | 32 pruebas unitarias del parser, los filtros y el simulador. |
| `npm run links` | Verifica enlaces y recursos internos. |
| `npm run check` | Ejecuta `npm test` + `npm run links`. |
| `npm run smoke` | 20 pruebas de humo contra la app real (requiere MongoDB y la web corriendo). |

---

## Arranque manual (tres terminales)

Útil si querés ver los registros de MongoDB y de la web por separado.

**Terminal 1 — MongoDB**

```powershell
npm run db
```

Crea `data/` y ejecuta `mongod` en `127.0.0.1:27017`. Dejala abierta.
Si ya tenés MongoDB como servicio de Windows, salteá este paso.

**Terminal 2 — datos de ejemplo**

```powershell
npm run seed
```

**Terminal 3 — web**

```powershell
npm start
```

Abrí **http://127.0.0.1:3000**.

---

## Terminal del servidor (simulación)

La página **Servidor** del menú lateral reproduce el arranque de `mongod` dentro de la web.
Es una **simulación didáctica**: no inicia ni detiene procesos reales.

1. Abrí **Servidor** en el menú.
2. Escribí `mongod` y presioná Enter.
3. Vas a ver la salida típica, incluida la línea `Waiting for connections`.
4. Al terminar, la página consulta el estado real:
   - **CONECTADO** si MongoDB está corriendo.
   - **SIN CONEXIÓN** si no lo está; en ese caso te muestra los pasos para levantarlo.
5. Probá `help`, `status`, `connect`, `version`, `dbpath` y `clear`.

> La simulación no enciende MongoDB. Para que la Consola funcione de verdad, MongoDB
> tiene que estar corriendo (`npm run up`, `npm run db` o Docker/Atlas).

---

## Configuración (`.env`)

`npm run setup` crea `.env` a partir de `.env.example` con estos valores:

```env
MONGODB_URI=mongodb://127.0.0.1:27017
MONGODB_DB=miTienda
PORT=3000
HOST=127.0.0.1
```

Si el puerto 3000 está ocupado:

```powershell
$env:PORT=3001; npm run up
```

En bash:

```bash
PORT=3001 npm run up
```

---

## Cómo comprobar que funciona

1. El indicador de conexión del menú lateral debe mostrar **Local** en verde.
2. Abrí **http://127.0.0.1:3000/api/estado** y verificá `ok: true`.
3. En la página **Datos** los conteos deben ser **12 productos / 6 clientes / 6 pedidos**.
4. En la página **Servidor**, ejecutá `status` y verificá que el badge diga **CONECTADO**.

---

## Recorrido de prueba sugerido (5–8 minutos)

1. **Teoría** — buscá `E11000` y probá el filtro por bloque.
2. **Esquema** — seleccioná `productos`, mirá campos, ejemplo y BSON; cambiá a `pedidos`.
3. **Datos** — revisá `datos.js` y los conteos 12/6/6.
4. **Servidor** — escribí `mongod`, mirá la salida simulada y el estado real; probá `help` y `status`.
5. **Consola** — ejecutá:
   ```js
   use miTienda
   db
   show collections
   db.productos.find({ precio: { $gt: 50 } })
   db.productos.insertOne({ nombre: "Producto demo", precio: 99 })
   ```
   Después usá **Probar duplicar _id** para ver el error E11000 real.
6. **Consultas** — cargá el preset «Precio ≥ 50 y stock > 0» y ejecutalo.
7. **Quiz** — respondé algunas preguntas y mirá la explicación.
8. **Atlas** — recorré los 7 pasos y el checklist.

---

## Pruebas automatizadas

Con la web y MongoDB corriendo:

```powershell
npm run smoke
```

Resultado esperado: **24/24 OK**. Al terminar deja los datos en 12/6/6.

Sin necesidad de MongoDB:

```powershell
npm run check
```

Resultado esperado: **32/32 tests** y **93 enlaces, 0 faltantes**.

---

## Solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| `ECONNREFUSED 127.0.0.1:27017` | MongoDB no está corriendo. | Usá `npm run up` (lo levanta solo) o `npm run db` en otra terminal. |
| `EADDRINUSE` al arrancar | Puerto 3000 ocupado. | `$env:PORT=3001; npm run up` |
| «No se encontró el ejecutable mongod» | MongoDB no está instalado o no está en el `PATH`. | Instalalo, usá Docker (`docker compose up -d mongo`) o definí `MONGOD_BIN`. |
| `npm run seed` falla | MongoDB no está corriendo. | Levantalo con `npm run up` o `npm run db`. Ya no hace falta `mongosh`. |
| La app dice «Sin conexión» | URI incorrecta o Atlas pausado. | Revisá `.env`, la IP permitida en Atlas y que el cluster esté activo. |
| `Authentication failed` / `bad auth` | Usuario o contraseña incorrectos. | Revisá Database Access y codificá caracteres especiales en la URL. |
| `IP … is not allowed` | IP no habilitada en Atlas. | Agregala en **Network Access**. |
| Los cambios del frontend no aparecen | Caché del navegador. | Recargá con `Ctrl` + `F5`. |
| Quiero volver a los datos originales | Se modificaron con la consola. | `npm run up -- --reseed` |
| El esquema no muestra una colección vacía | MongoDB crea colecciones de forma diferida. | Insertá al menos un documento o usá `createCollection`. |
| MongoDB no arranca con `npm run up` | Puerto ocupado, datos corruptos o permisos. | Revisá el registro en `data/mongod.log`. |

---

## Cómo detener todo

- **Con `npm run up`:** `Ctrl` + `C` en la terminal. Apaga la web y, si el script
  inició MongoDB, también lo apaga de forma ordenada.
- **Arranque manual:** `Ctrl` + `C` primero en la terminal de la web y después en
  la de MongoDB.
- **Con Docker:** `docker compose down`.

---

## Estructura de los scripts de arranque

```text
scripts/
├─ setup.js        # npm run setup: verifica Node, instala, crea .env, detecta mongod
├─ levantar.js     # npm run up: MongoDB + datos + web en un solo comando
├─ sembrar.js      # npm run seed: carga datos con el driver (sin mongosh)
├─ iniciar-db.js   # npm run db: solo MongoDB local
├─ comun.js        # utilidades: detectar mongod y esperar puertos
├─ smoke.js        # npm run smoke
└─ verificar-enlaces.js
```

---

## Notas de seguridad

Esta app es educativa y **no tiene autenticación**. La consola puede borrar bases
de datos.

- Escucha en `127.0.0.1`, no en `0.0.0.0`. No la expongas a internet tal como está.
- `.env`, `node_modules/` y `data/` están en `.gitignore`.
- Para Atlas, usá una contraseña fuerte y limitá las IPs permitidas.
