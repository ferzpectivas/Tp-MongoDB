// Navegación lateral, estado de conexión y menú móvil.
// Se importa desde todas las páginas.

import { api } from './api.js';
import { mostrarInfo } from './ui.js';

const ITEMS = [
  { id: 'teoria', href: 'index.html', etiqueta: 'Teoría', icono: 'libro' },
  { id: 'esquema', href: 'esquema.html', etiqueta: 'Esquema', icono: 'arbol' },
  { id: 'semillas', href: 'semillas.html', etiqueta: 'Datos', icono: 'base' },
  { id: 'servidor', href: 'servidor.html', etiqueta: 'Servidor', icono: 'servidor' },
  { id: 'consola', href: 'consola.html', etiqueta: 'Consola', icono: 'terminal' },
  { id: 'consultas', href: 'consultas.html', etiqueta: 'Consultas', icono: 'filtro' },
  { id: 'quiz', href: 'quiz.html', etiqueta: 'Quiz', icono: 'check' },
  { id: 'atlas', href: 'atlas.html', etiqueta: 'Atlas', icono: 'nube' },
];

const ICONOS = {
  libro: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z"/><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20"/>',
  arbol: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
  base: '<ellipse cx="12" cy="5" rx="7" ry="3"/><path d="M5 5v6c0 1.7 3.1 3 7 3s7-1.3 7-3V5"/><path d="M5 11v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>',
  servidor: '<rect x="3" y="4" width="18" height="6" rx="1.5"/><rect x="3" y="14" width="18" height="6" rx="1.5"/><path d="M7 7h.01M7 17h.01"/>',
  terminal: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/>',
  filtro: '<path d="M4 5h16l-6 7v6l-4 2v-8L4 5Z"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  nube: '<path d="M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.5 4.5 0 0 1 .5 9H7Z"/>',
};

function svg(nombre) {
  return `<svg class="icono-nav" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONOS[nombre] || ''}</svg>`;
}

function crearSidebar() {
  const sidebar = document.getElementById('sidebar');
  if (!sidebar) return;

  const pagina = document.body.dataset.pagina || 'teoria';

  const enlaces = ITEMS.map(
    (item) => `
      <a class="menu-enlace ${item.id === pagina ? 'activo' : ''}" href="${item.href}" ${
        item.id === pagina ? 'aria-current="page"' : ''
      }>
        ${svg(item.icono)}
        <span>${item.etiqueta}</span>
      </a>`
  ).join('');

  // Los integrantes se muestran en todas las páginas, en el pie del menú.
  const bloqueIntegrantes = `
    <div class="sidebar-grupo">
      <p class="sidebar-etiqueta">Integrantes</p>
      <ul class="sidebar-lista">
        <li>Santino Vignolo</li>
        <li>Mauricio Sanchez</li>
        <li>Lola Torres</li>
        <li>Agustin Vasto</li>
        <li>Fernando Legal</li>
      </ul>
      <p class="sidebar-nota sidebar-profesor">Profesor: Joaquín Delgado</p>
    </div>`;

  sidebar.innerHTML = `
    <a class="marca" href="index.html" aria-label="MongoAprende, ir al inicio">
      <span class="marca-icono" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
          <path d="M12 3c3.5 3.2 5 6.3 5 9.2A5 5 0 0 1 7 12.2C7 9.3 8.5 6.2 12 3Z"/>
          <path d="M12 12v9"/>
        </svg>
      </span>
      <span class="marca-texto">Mongo<strong>Aprende</strong></span>
    </a>

    <nav class="menu" aria-label="Secciones de la aplicación">
      ${enlaces}
    </nav>

    <div class="sidebar-pie">
      ${bloqueIntegrantes}
      <p class="sidebar-etiqueta">TP Bases de Datos</p>
      <p class="sidebar-nota">36 preguntas · MongoDB + Atlas</p>
    </div>
  `;

  // Cerrar el menú móvil al navegar.
  sidebar.querySelectorAll('a').forEach((a) => {
    a.addEventListener('click', () => document.body.classList.remove('menu-abierto'));
  });
}

function crearBotonMenu() {
  const boton = document.getElementById('menu-boton');
  if (!boton) return;

  boton.addEventListener('click', () => {
    document.body.classList.toggle('menu-abierto');
    boton.setAttribute(
      'aria-expanded',
      document.body.classList.contains('menu-abierto') ? 'true' : 'false'
    );
  });

  const fondo = document.createElement('div');
  fondo.className = 'fondo-menu';
  fondo.addEventListener('click', () => document.body.classList.remove('menu-abierto'));
  document.body.appendChild(fondo);
}

function nodoEstado(estado) {
  const div = document.createElement('div');
  div.className = 'estado-detalle';

  const dl = document.createElement('dl');

  const filas = [
    ['Estado', estado.conectado ? 'Conectado' : 'Sin conexión'],
    ['Base de datos', estado.db || '—'],
    ['Servidor', estado.host || '—'],
    ['Tipo', estado.atlas ? 'Atlas (nube)' : 'Local'],
  ];

  if (estado.version) filas.push(['Versión', estado.version]);
  if (estado.latenciaMs != null) filas.push(['Latencia', `${estado.latenciaMs} ms`]);

  for (const [clave, valor] of filas) {
    const dt = document.createElement('dt');
    dt.textContent = clave;
    const dd = document.createElement('dd');
    dd.textContent = String(valor);
    dl.append(dt, dd);
  }

  div.appendChild(dl);

  if (!estado.conectado) {
    const ayuda = document.createElement('p');
    ayuda.className = 'aviso aviso-error';
    ayuda.textContent = estado.ayuda || 'Revisá la conexión a MongoDB.';
    div.appendChild(ayuda);

    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'btn btn-secundario';
    boton.textContent = 'Reintentar conexión';
    boton.addEventListener('click', () => actualizarEstado());
    div.appendChild(boton);
  }

  return div;
}

async function actualizarEstado() {
  const pill = document.getElementById('estado-conexion');
  if (!pill) return;

  pill.className = 'estado-pill conectando';
  pill.textContent = 'Conectando…';

  try {
    const estado = await api.estado();
    pill.textContent = '';
    pill.className = `estado-pill ${estado.conectado ? 'conectado' : 'desconectado'}`;

    const punto = document.createElement('span');
    punto.className = 'punto';
    punto.setAttribute('aria-hidden', 'true');

    const texto = document.createElement('span');
    texto.textContent = estado.conectado ? 'MongoDB conectado' : 'Sin conexión';

    pill.append(punto, texto);

    pill.onclick = () => {
      mostrarInfo('Estado de la conexión', nodoEstado(estado));
    };
  } catch {
    pill.className = 'estado-pill desconectado';
    pill.textContent = 'Servidor no disponible';
  }
}

crearSidebar();
crearBotonMenu();
actualizarEstado();
setInterval(actualizarEstado, 30000);
