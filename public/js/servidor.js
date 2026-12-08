// Servidor: simulador didáctico del arranque de mongod.
// No ejecuta procesos: pide la salida simulada al backend y muestra
// el estado real de la conexión consultando /api/estado.

import { api } from './api.js';
import { qs } from './dom.js';
import { toast } from './ui.js';

const salida = qs('#salida');
const entrada = qs('#entrada');
const botonEjecutar = qs('#btn-ejecutar');
const prompt = qs('#prompt');
const estadoBadge = qs('#estado-badge');
const estadoDatos = qs('#estado-datos');

const estado = {
  historial: [],
  indiceHistorial: 0,
  borrador: '',
  ejecutando: false,
  guia: null,
};

function esperar(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function irAlFinal() {
  salida.scrollTop = salida.scrollHeight;
}

function actualizarPrompt() {
  prompt.textContent = '$';
}

function mostrarBienvenida(guia = estado.guia) {
  salida.innerHTML = '';

  const div = document.createElement('div');
  div.className = 'bienvenida';

  const p = document.createElement('p');
  p.innerHTML =
    '<strong>Simulador del servidor MongoDB.</strong> Escribí <code>mongod</code> para ver el ' +
    'arranque, o <code>help</code> para la lista de comandos.';

  const advertencia = document.createElement('p');
  advertencia.style.marginTop = '8px';
  advertencia.textContent =
    (guia && guia.advertencia) || 'Modo simulación: no se ejecutan procesos reales.';

  div.append(p, advertencia);
  salida.appendChild(div);
}

function agregarComando(linea) {
  const bloque = document.createElement('div');
  bloque.className = 'salida-bloque';

  const fila = document.createElement('div');
  fila.className = 'salida-comando';

  const signo = document.createElement('span');
  signo.className = 'prompt';
  signo.textContent = '$';

  const texto = document.createElement('span');
  texto.className = 'comando-texto';
  texto.textContent = linea;

  fila.append(signo, texto);
  bloque.appendChild(fila);
  salida.appendChild(bloque);
  irAlFinal();
  return bloque;
}

function agregarResultado(bloque) {
  const contenedor = document.createElement('div');
  contenedor.className = 'salida-resultado';
  bloque.appendChild(contenedor);
  return contenedor;
}

function agregarLinea(contenedor, texto, clase = 'log') {
  if (texto === undefined || texto === null) return;
  const linea = document.createElement('div');
  linea.className = `linea-log ${clase || 'log'}`;
  linea.textContent = texto;
  contenedor.appendChild(linea);
  irAlFinal();
}

function agregarTexto(bloque, texto) {
  if (texto === undefined || texto === null || texto === '') return;
  const pre = document.createElement('pre');
  pre.className = 'salida-texto';
  pre.textContent = texto;
  const contenedor = document.createElement('div');
  contenedor.className = 'salida-resultado';
  contenedor.appendChild(pre);
  bloque.appendChild(contenedor);
  irAlFinal();
}

function agregarNota(bloque, texto, sugerencia = false) {
  if (!texto) return;
  const nota = document.createElement('p');
  nota.className = `salida-nota${sugerencia ? ' sugerencia' : ''}`;
  nota.textContent = texto;
  bloque.appendChild(nota);
  irAlFinal();
}

function agregarError(bloque, respuesta) {
  const error = (respuesta && respuesta.error) || {};
  const caja = document.createElement('div');
  caja.className = 'salida-error';

  const titulo = document.createElement('span');
  titulo.className = 'titulo-error';
  titulo.textContent = error.tipo || 'Error';

  const mensaje = document.createElement('span');
  mensaje.textContent = error.mensaje || 'No se pudo ejecutar el comando.';

  caja.append(titulo, mensaje);
  bloque.appendChild(caja);

  if (error.sugerencia) agregarNota(bloque, error.sugerencia, true);
  irAlFinal();
}

function renderEstado(real) {
  const conectado = Boolean(real && real.conectado);

  estadoBadge.textContent = conectado ? 'CONECTADO' : 'SIN CONEXIÓN';
  estadoBadge.className = `badge ${conectado ? 'badge-verde' : 'badge-rojo'}`;

  estadoDatos.innerHTML = '';

  const filas = [
    ['Estado', conectado ? 'Conectado' : 'Sin conexión'],
    ['Base', (real && real.db) || '—'],
    ['Servidor', (real && real.host) || '—'],
    ['Tipo', real && real.atlas ? 'Atlas (nube)' : 'Local'],
  ];

  if (real && real.version) filas.push(['Versión', real.version]);
  if (real && real.latenciaMs != null) filas.push(['Latencia', `${real.latenciaMs} ms`]);
  if (!conectado && real && real.ayuda) filas.push(['Ayuda', real.ayuda]);

  for (const [clave, valor] of filas) {
    const dt = document.createElement('dt');
    dt.textContent = clave;
    const dd = document.createElement('dd');
    dd.textContent = String(valor);
    estadoDatos.append(dt, dd);
  }
}

async function cargarEstadoReal({ anunciar = false } = {}) {
  try {
    const real = await api.estado();
    renderEstado(real);
    if (anunciar) {
      toast(
        real.conectado ? 'MongoDB está conectado.' : 'Todavía no hay una conexión real.',
        real.conectado ? 'ok' : 'error'
      );
    }
    return real;
  } catch (error) {
    renderEstado({ conectado: false, ayuda: 'No se pudo consultar el estado.' });
    if (anunciar) toast(error.message || 'No se pudo consultar el estado.', 'error');
    return null;
  }
}

function renderGuia(guia) {
  estado.guia = guia;

  const pasos = qs('#pasos');
  if (pasos && Array.isArray(guia.pasos)) {
    pasos.innerHTML = '';
    for (const paso of guia.pasos) {
      const li = document.createElement('li');
      const titulo = document.createElement('strong');
      titulo.textContent = paso.titulo;
      li.appendChild(titulo);
      if (paso.detalle) {
        li.appendChild(document.createElement('br'));
        const detalle = document.createElement('code');
        detalle.textContent = paso.detalle;
        li.appendChild(detalle);
      }
      pasos.appendChild(li);
    }
  }

  const contenedor = qs('#comandos');
  if (contenedor && Array.isArray(guia.comandos)) {
    contenedor.innerHTML = '';
    for (const comando of guia.comandos) {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'paleta-item';
      boton.title = `Clic para cargar · doble clic para ejecutar\n${comando.comando}`;

      const flecha = document.createElement('span');
      flecha.className = 'flecha';
      flecha.textContent = '›';

      const texto = document.createElement('span');
      texto.className = 'paleta-texto';
      texto.textContent = comando.comando;

      const detalle = document.createElement('small');
      detalle.textContent = comando.descripcion;
      texto.appendChild(detalle);

      boton.append(flecha, texto);

      boton.addEventListener('click', () => {
        entrada.value = comando.comando;
        entrada.focus();
      });

      boton.addEventListener('dblclick', (evento) => {
        evento.preventDefault();
        ejecutar(comando.comando);
      });

      contenedor.appendChild(boton);
    }
  }

  qs('#comandos-total').textContent = `${(guia.comandos || []).length} comandos`;

  const alternativas = qs('#alternativas');
  if (alternativas && Array.isArray(guia.alternativas)) {
    alternativas.innerHTML = '';
    for (const alt of guia.alternativas) {
      const caja = document.createElement('div');
      caja.className = 'servidor-alternativa';

      const nombre = document.createElement('strong');
      nombre.textContent = alt.nombre;

      const comando = document.createElement('code');
      comando.textContent = alt.comando;

      const nota = document.createElement('small');
      nota.textContent = alt.nota;

      caja.append(nombre, comando, nota);
      alternativas.appendChild(caja);
    }
  }

  if (!salida.querySelector('.salida-bloque')) mostrarBienvenida(guia);
}

function ocupado(valor) {
  estado.ejecutando = valor;
  entrada.disabled = valor;
  botonEjecutar.disabled = valor;
  botonEjecutar.textContent = valor ? 'Simulando…' : 'Ejecutar';
}

async function ejecutarSimulacion(texto) {
  const bloque = agregarComando(texto);

  const avisoEspera = document.createElement('div');
  avisoEspera.className = 'linea-log tenue';
  avisoEspera.textContent = '[simulación] Consultando el estado real de la conexión…';
  bloque.appendChild(avisoEspera);
  irAlFinal();

  ocupado(true);

  try {
    const respuesta = await api.servidorSimular(texto);
    avisoEspera.remove();

    if (!respuesta || respuesta.ok === false) {
      agregarError(bloque, respuesta || {});
      return;
    }

    if (Array.isArray(respuesta.lineas) && respuesta.lineas.length > 0) {
      const contenedor = agregarResultado(bloque);
      for (const linea of respuesta.lineas) {
        if (linea.retrasoMs) await esperar(linea.retrasoMs);
        agregarLinea(contenedor, linea.texto, linea.clase);
      }
    }

    if (respuesta.texto) agregarTexto(bloque, respuesta.texto);
    if (respuesta.estadoReal) renderEstado(respuesta.estadoReal);

    if (respuesta.tipo === 'connect') {
      const conectado = Boolean(respuesta.estadoReal && respuesta.estadoReal.conectado);
      toast(
        conectado ? 'Conexión verificada.' : 'Todavía no hay una conexión real.',
        conectado ? 'ok' : 'error'
      );
    }
  } catch (error) {
    avisoEspera.remove();
    const caja = document.createElement('div');
    caja.className = 'salida-error';

    const titulo = document.createElement('span');
    titulo.className = 'titulo-error';
    titulo.textContent = 'Sin conexión';

    const mensaje = document.createElement('span');
    mensaje.textContent =
      error.message || 'No se pudo hablar con el servidor de MongoAprende.';

    caja.append(titulo, mensaje);
    bloque.appendChild(caja);
    agregarNota(bloque, 'Revisá que la web esté corriendo con npm start.', true);
  } finally {
    avisoEspera.remove();
    ocupado(false);
    entrada.focus();
    irAlFinal();
  }
}

function recordar(linea) {
  const historial = estado.historial;
  if (historial[historial.length - 1] !== linea) historial.push(linea);
  if (historial.length > 100) historial.shift();
  estado.indiceHistorial = historial.length;
  estado.borrador = '';
}

async function ejecutar(linea, { recordarComando = true } = {}) {
  const texto = String(linea || '').trim();
  if (!texto || estado.ejecutando) return;

  entrada.value = '';
  if (recordarComando) recordar(texto);

  if (texto.toLowerCase() === 'clear' || texto.toLowerCase() === 'limpiar') {
    limpiar();
    return;
  }

  await ejecutarSimulacion(texto);
}

function navegarHistorial(direccion) {
  const historial = estado.historial;
  if (historial.length === 0) return;

  if (direccion < 0) {
    if (estado.indiceHistorial === historial.length) estado.borrador = entrada.value;
    estado.indiceHistorial = Math.max(0, estado.indiceHistorial - 1);
    entrada.value = historial[estado.indiceHistorial] || '';
  } else {
    if (estado.indiceHistorial < historial.length) estado.indiceHistorial += 1;
    entrada.value =
      estado.indiceHistorial === historial.length
        ? estado.borrador
        : historial[estado.indiceHistorial] || '';
  }

  const largo = entrada.value.length;
  entrada.setSelectionRange(largo, largo);
}

function limpiar() {
  mostrarBienvenida();
  entrada.focus();
}

async function cargarGuia() {
  try {
    const guia = await api.servidorGuia();
    if (guia && guia.ok !== false) renderGuia(guia);
  } catch {
    // La página sigue funcionando con el texto de bienvenida.
  }
}

function conectarEventos() {
  botonEjecutar?.addEventListener('click', () => ejecutar(entrada.value));

  entrada?.addEventListener('keydown', (evento) => {
    if (evento.key === 'Enter') {
      evento.preventDefault();
      ejecutar(entrada.value);
    } else if (evento.key === 'ArrowUp') {
      evento.preventDefault();
      navegarHistorial(-1);
    } else if (evento.key === 'ArrowDown') {
      evento.preventDefault();
      navegarHistorial(1);
    } else if (evento.key === 'Escape') {
      entrada.value = '';
    }
  });

  document.addEventListener('keydown', (evento) => {
    if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === 'l') {
      evento.preventDefault();
      limpiar();
    }
  });

  qs('#btn-limpiar')?.addEventListener('click', limpiar);
  qs('#btn-ayuda')?.addEventListener('click', () => ejecutar('help'));
  qs('#btn-simular')?.addEventListener('click', () => ejecutar('mongod'));
  qs('#btn-verificar')?.addEventListener('click', () => cargarEstadoReal({ anunciar: true }));
}

async function iniciar() {
  actualizarPrompt();
  mostrarBienvenida();
  conectarEventos();

  await Promise.all([cargarGuia(), cargarEstadoReal()]);

  const parametro = new URLSearchParams(location.search).get('cmd');
  if (parametro) {
    entrada.value = parametro;
    toast('Comando cargado. Presioná Enter para ejecutarlo.', 'info');
  }

  entrada.focus();
  setInterval(() => cargarEstadoReal(), 30000);
}

iniciar();
