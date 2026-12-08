# Requerimientos — MongoAprende

## REQ-01 — Terminal web didáctica del servidor MongoDB (`mongod`)

| Campo | Valor |
|---|---|
| Estado | Implementado |
| Prioridad | Media |
| Módulo | Servidor (nuevo) |
| Tipo | Funcionalidad didáctica |
| Dependencias | App MongoAprende, `/api/estado`, menú lateral |
| Fecha | 2026-12-08 |

---

## 1. Contexto

MongoAprende ya tiene una **Consola** que ejecuta comandos reales contra MongoDB, pero no muestra el paso previo: el arranque del servidor `mongod`. Si MongoDB no está corriendo, la Consola falla con `ECONNREFUSED` y el estudiante no ve la relación entre el proceso del servidor y la conexión de la app.

La aplicación se usa en el TP de Bases de Datos con MongoDB local, Docker o Atlas. Se necesita una página que explique el arranque y guíe la conexión sin exigir que el alumno abra otra terminal del sistema para entender el flujo.

---

## 2. Objetivo

Agregar una página **Servidor** con una terminal **simulada** que:

- Reproduzca la salida típica del arranque de `mongod`.
- Muestre instrucciones claras para levantar MongoDB de verdad.
- Refleje el estado **real** de la conexión de la app.
- No inicie ni detenga procesos del sistema operativo.

---

## 3. Historia de usuario

> **Como** estudiante del TP de Bases de Datos,
> **quiero** escribir `mongod` en una terminal dentro de la web y ver qué ocurre al arrancar MongoDB,
> **para** entender el flujo de conexión y saber cómo levantar el servidor, sin abrir una terminal del sistema.

---

## 4. Alcance

### Incluye

- Página `public/servidor.html` con:
  - Terminal con historial, `Enter`, `↑`/`↓` y `Ctrl`+`L`.
  - Banner permanente de **modo simulación**.
  - Tarjeta de **estado real** de la conexión.
  - Panel **“Cómo proceder”** con los pasos reales.
  - Paleta de comandos y alternativas (Docker, MongoDB local, Atlas).
- Comandos simulados: `mongod`, `status`, `connect`, `version`, `dbpath`, `help`, `clear`.
- Secuencia de arranque simulada con líneas tipo `mongod` y pausas didácticas.
- Consulta real a `/api/estado` para mostrar **CONECTADO** o **SIN CONEXIÓN**.
- Entrada **Servidor** en el menú lateral.
- Endpoints:
  - `GET /api/servidor/guia`
  - `POST /api/servidor/simular` con `{ "linea": "mongod" }`.
- Pruebas unitarias y de humo.

### No incluye

- Ejecutar `mongod`, Docker o cualquier proceso del sistema desde la web.
- Iniciar, detener o reiniciar servicios de Windows.
- Autenticación, HTTPS o despliegue público.
- Modificar documentos o bases de datos.
- Reemplazar la Consola real: la Consola sigue siendo la que ejecuta comandos contra MongoDB.

---

## 5. Flujo principal

1. El usuario abre **Servidor** desde el menú lateral.
2. La página muestra el banner de simulación y consulta el estado real.
3. El usuario escribe `mongod` y presiona **Enter** (o usa **Simular mongod**).
4. La terminal reproduce la salida de arranque con pausas.
5. Al terminar, la página consulta `/api/estado`:
   - **Conectado:** muestra **CONECTADO**, base, host, tipo, versión y latencia; invita a abrir la Consola.
   - **Sin conexión:** muestra **SIN CONEXIÓN** y los pasos para levantar MongoDB (`npm run up`, `npm run db`, Docker o Atlas).
6. El usuario puede ejecutar `help`, `status`, `connect`, `version`, `dbpath` o `clear`.
7. El botón **Verificar conexión** actualiza el estado sin recargar la página.

---

## 6. Criterios de aceptación (Given-When-Then)

### CA-01 — Simulación del arranque

**Dado** que la web está abierta,
**cuando** el usuario escribe `mongod`,
**entonces** la terminal muestra un bloque de comando y reproduce al menos cinco líneas, incluida `Waiting for connections`, sin crear ningún proceso del sistema.

### CA-02 — Estado conectado

**Dado** que hay un MongoDB real conectado,
**cuando** termina la simulación,
**entonces** el badge muestra **CONECTADO** y se muestran la base, el host, el tipo, la versión y la latencia.

### CA-03 — Estado sin conexión

**Dado** que no hay un MongoDB real escuchando,
**cuando** termina la simulación,
**entonces** el badge muestra **SIN CONEXIÓN** y se listan los pasos para levantarlo con `npm run up`, `npm run db` o Docker.

### CA-04 — URI de Atlas

**Dado** que `MONGODB_URI` apunta a Atlas,
**cuando** el usuario ejecuta `mongod`,
**entonces** la salida aclara que no hace falta iniciar un `mongod` local.

### CA-05 — Comando desconocido

**Dado** un comando no soportado, como `rm -rf /`,
**cuando** el usuario lo ejecuta,
**entonces** la API responde `400` con `ok: false`, un mensaje y una sugerencia, y la interfaz no ejecuta nada.

### CA-06 — Ayuda

**Dado** que el usuario ejecuta `help`,
**entonces** ve la lista de comandos y una aclaración explícita de que la terminal es una simulación.

### CA-07 — Limpiar

**Dado** que el usuario ejecuta `clear` (o presiona `Ctrl`+`L`),
**entonces** la salida se limpia y vuelve el mensaje de bienvenida.

### CA-08 — Verificación manual

**Dado** que el usuario hace clic en **Verificar conexión**,
**entonces** se actualiza la tarjeta de estado real sin recargar la página.

### CA-09 — Responsive

**Dado** un ancho de pantalla menor a 960 px,
**entonces** la terminal y el panel de instrucciones se apilan y siguen siendo usables.

### CA-10 — Pruebas

**Dado** que se ejecuta `npm run check`,
**entonces** pasan las pruebas unitarias y la verificación de enlaces internos.

---

## 7. Requisitos no funcionales

| Requisito | Detalle |
|---|---|
| Seguridad | No hay `spawn`, `exec` ni evaluación de comandos. Solo se interpreta una lista blanca y se devuelve texto. |
| Privacidad | La página escucha en `127.0.0.1`, igual que el resto de la app. |
| Dependencias | No se agregan dependencias nuevas. |
| Rendimiento | La respuesta con conexión es menor a 1 s; sin conexión puede llegar a 2 s por el timeout del driver. |
| Accesibilidad | `aria-live`, etiquetas de formulario, foco visible y navegación por teclado. |
| Compatibilidad | Node.js 20.19+, navegadores modernos, Windows/macOS/Linux. |
| Mantenibilidad | Contenido separado en `src/contenido/servidor-simulador.js` y lógica pura en `src/servidor-simulador.js`. |

---

## 8. Riesgos y mitigaciones

| Riesgo | Mitigación |
|---|---|
| Confundir la simulación con control real | Banner y badge **SIMULACIÓN** permanentes; textos explícitos en la bienvenida y en `help`. |
| Mostrar “conectado” cuando no lo está | El estado se obtiene de `/api/estado`; la simulación solo completa el mensaje cuando hay conexión real. |
| Estado desactualizado | Botón **Verificar conexión** y actualización automática cada 30 segundos. |
| MongoDB no instalado | Alternativas Docker, `npm run db` y Atlas en el panel lateral. |
| Esperar que la web encienda MongoDB | Documentado en el alcance y en el README; el flujo real usa `npm run up`. |
| Atlas pausado o IP no permitida | El error de `/api/estado` incluye ayuda específica y la página la muestra. |

---

## 9. Archivos involucrados

```text
public/servidor.html
public/js/servidor.js
public/js/api.js
public/js/nav.js
public/css/paginas.css
src/servidor-simulador.js
src/contenido/servidor-simulador.js
src/rutas.js
scripts/smoke.js
tests/servidor-simulador.test.js
README.md
Documentos/arranque.md
Documentos/requerimientos.md
```

---

## 10. Referencias

- `README.md` — descripción general, API y recorrido de demo.
- `Documentos/arranque.md` — cómo levantar la app.
- `src/db.js` — estado y ayuda de conexión.
- `public/consola.html` — consola real de MongoDB.
- Documentación oficial de MongoDB: [mongodb.com/docs](https://www.mongodb.com/docs/).
