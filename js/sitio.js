/* SUDECO Constructora — comportamiento del sitio.
   ==========================================================================
   DATOS DE CONTACTO: complete aquí. Lo que quede vacío ('') no se muestra.
   - whatsapp: solo números, con 506 delante. Ejemplo: '50688887777'
   - telefono: como quiere que se lea. Ejemplo: '2711-0000'
   - portal: enlace del portal donde las familias consultan su trámite
   ========================================================================== */
const SUDECO = {
  whatsapp: '50663902187',
  mensajeWhatsapp: 'Hola SUDECO, quiero información para construir.',
  mensajeBono: 'Hola SUDECO, quiero información sobre el bono de vivienda.',
  telefono: '4034-6044',
  correo: 'administrativo@sudecocr.com',
  direccion: '',
  horario: '',
  facebook: 'https://www.facebook.com/ConstructoraSudeco/',   // enlaces completos (https://...)
  instagram: 'https://www.instagram.com/constructora_sudeco/',
  tiktok: 'https://www.tiktok.com/@constructora_sudeco',
  portal: ''
};

(function () {
  'use strict';
  const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Enlaces de WhatsApp: si no hay número, llevan a la sección de contacto.
  const numero = String(SUDECO.whatsapp || '').replace(/\D/g, '');
  document.querySelectorAll('[data-whatsapp]').forEach((enlace) => {
    if (numero.length >= 8) {
      enlace.href = 'https://wa.me/' + numero + '?text=' + encodeURIComponent(enlace.dataset.mensaje || SUDECO.mensajeWhatsapp);
      enlace.target = '_blank';
      enlace.rel = 'noopener';
    } else {
      enlace.href = '#contacto';
    }
  });

  // Datos de contacto.
  const destinos = {
    telefono: (v) => { const d = v.replace(/[^\d+]/g, ''); return 'tel:' + (/^\d{8}$/.test(d) ? '+506' + d : d); },
    correo: (v) => 'mailto:' + v,
    facebook: (v) => v,
    instagram: (v) => v,
    tiktok: (v) => v,
    portal: (v) => v
  };
  document.querySelectorAll('[data-datos] [data-campo]').forEach((fila) => {
    const campo = fila.dataset.campo;
    const valor = String(SUDECO[campo] || '').trim();
    if (!valor) { fila.hidden = true; return; }
    const enlace = fila.querySelector('a');
    const texto = fila.querySelector('p');
    if (enlace) {
      enlace.href = destinos[campo](valor);
      const red = ['facebook', 'instagram', 'tiktok'].indexOf(campo) >= 0;
      if (campo !== 'portal') enlace.textContent = red ? (campo === 'facebook' ? 'Constructora Sudeco' : '@constructora_sudeco') : valor;
      if (red || campo === 'portal') { enlace.target = '_blank'; enlace.rel = 'noopener'; }
    } else if (texto) {
      texto.textContent = valor;
    }
  });

  // Redes sociales en el pie: solo las que tengan enlace.
  const redes = document.querySelector('[data-redes]');
  if (redes) {
    let alguna = false;
    redes.querySelectorAll('[data-red]').forEach((li) => {
      if (li.dataset.red === 'whatsapp') { li.hidden = numero.length < 8; alguna = alguna || !li.hidden; return; }
      const url = String(SUDECO[li.dataset.red] || '').trim();
      if (!/^https:\/\//.test(url)) { li.hidden = true; return; }
      const a = li.querySelector('a'); a.href = url; a.target = '_blank'; a.rel = 'noopener'; alguna = true;
    });
    redes.hidden = !alguna;
  }

  // Orientación de requisitos (no sustituye el estudio de la entidad autorizada).
  const casillas = Array.from(document.querySelectorAll('.chequeo input[type="checkbox"]'));
  const resultado = document.getElementById('resultado');
  function botonWhatsapp(texto) {
    const a = document.createElement('a');
    a.className = 'boton';
    a.dataset.whatsapp = '';
    a.textContent = texto;
    if (numero.length >= 8) {
      a.href = 'https://wa.me/' + numero + '?text=' + encodeURIComponent(SUDECO.mensajeBono);
      a.target = '_blank'; a.rel = 'noopener';
    } else {
      a.href = '#contacto';
    }
    return a;
  }
  function actualizar() {
    const marcadas = casillas.filter((c) => c.checked).length;
    const faltan = casillas.length - marcadas;
    resultado.replaceChildren();
    resultado.classList.toggle('listo', faltan === 0);
    const p = document.createElement('p');
    if (marcadas === 0) {
      p.textContent = 'Marque las condiciones para ver una orientación.';
      resultado.append(p);
      return;
    }
    if (faltan === 0) {
      p.innerHTML = '<strong>Cumple las cinco condiciones básicas.</strong> El siguiente paso es revisar sus documentos y escoger la modalidad. Escríbanos y lo vemos juntos.';
    } else {
      p.innerHTML = '<strong>Falta confirmar ' + (faltan === 1 ? 'una condición' : faltan + ' condiciones') + '.</strong> No se desanime: a veces hay una modalidad que sí aplica. Escríbanos y revisamos su caso.';
    }
    const aviso = document.createElement('p');
    aviso.className = 'nota-chica';
    aviso.textContent = 'Es solo una orientación: la decisión final la toman la entidad autorizada y el BANHVI.';
    resultado.append(p, aviso, botonWhatsapp('Escribir por WhatsApp'));
  }
  casillas.forEach((c) => c.addEventListener('change', actualizar));

  // Las etapas del trámite se marcan a medida que se leen.
  const pasos = Array.from(document.querySelectorAll('.paso'));
  if (pasos.length && 'IntersectionObserver' in window && !reducido) {
    pasos[0].classList.add('activo');
    const observador = new IntersectionObserver((entradas) => {
      entradas.forEach((entrada) => {
        if (!entrada.isIntersecting) return;
        const n = Number(entrada.target.dataset.paso);
        pasos.forEach((p) => p.classList.toggle('activo', Number(p.dataset.paso) <= n));
      });
    }, { rootMargin: '-45% 0px -45% 0px' });
    pasos.forEach((p) => observador.observe(p));
  } else {
    pasos.forEach((p) => p.classList.add('activo'));
  }

  // Galería de obras: filtros y visor de fotos (flechas del teclado, deslizar en el celular).
  const galeria = document.querySelector('[data-galeria]');
  const visor = document.querySelector('[data-visor]');
  if (galeria) {
    const items = Array.from(galeria.querySelectorAll('li'));
    const verMas = document.querySelector('[data-ver-mas]');
    const PRIMERAS = 9;    // la destacada ocupa cuatro espacios: con 9 fotos se llenan cuatro filas parejas
    let filtro = 'todas', todas = false;
    const delFiltro = () => items.filter((li) => filtro === 'todas' || li.dataset.tipo === filtro);
    const aplicar = () => {
      const lista = delFiltro();
      items.forEach((li) => { li.hidden = true; });
      lista.forEach((li, i) => { li.hidden = !todas && i >= PRIMERAS; });
      if (verMas) verMas.hidden = todas || lista.length <= PRIMERAS;
    };
    document.querySelectorAll('[data-filtro]').forEach((boton) => {
      boton.addEventListener('click', () => {
        filtro = boton.dataset.filtro; todas = false;
        document.querySelectorAll('[data-filtro]').forEach((b) => b.setAttribute('aria-pressed', String(b === boton)));
        aplicar();
      });
    });
    if (verMas) verMas.addEventListener('click', () => {
      const primeraNueva = delFiltro()[PRIMERAS];
      todas = true; aplicar();
      if (primeraNueva) primeraNueva.querySelector('[data-foto]').focus({ preventScroll: true });
    });
    aplicar();
    if (visor && typeof visor.showModal === 'function') {
      const img = visor.querySelector('[data-visor-img]');
      const texto = visor.querySelector('[data-visor-texto]');
      const tipo = visor.querySelector('[data-visor-tipo]');
      let visibles = [], actual = 0, origen = null;
      const mostrar = (i) => {
        actual = (i + visibles.length) % visibles.length;
        const enlace = visibles[actual].querySelector('[data-foto]');
        const mini = enlace.querySelector('img');
        img.src = enlace.getAttribute('href');
        img.alt = mini.alt;
        texto.textContent = mini.alt;
        tipo.textContent = visibles[actual].dataset.tipo === 'obra' ? 'En construcción' : 'Terminada';
        // precargar la siguiente
        const sig = visibles[(actual + 1) % visibles.length];
        if (sig) { const pre = new Image(); pre.src = sig.querySelector('[data-foto]').getAttribute('href'); }
      };
      galeria.addEventListener('click', (ev) => {
        const enlace = ev.target.closest('[data-foto]');
        if (!enlace) return;
        ev.preventDefault();
        visibles = delFiltro();
        origen = enlace;
        mostrar(visibles.indexOf(enlace.closest('li')));
        visor.showModal();
      });
      visor.querySelector('[data-visor-anterior]').addEventListener('click', () => mostrar(actual - 1));
      visor.querySelector('[data-visor-siguiente]').addEventListener('click', () => mostrar(actual + 1));
      visor.querySelector('[data-visor-cerrar]').addEventListener('click', () => visor.close());
      visor.addEventListener('click', (ev) => { if (ev.target === visor) visor.close(); });
      visor.addEventListener('keydown', (ev) => {
        if (ev.key === 'ArrowLeft') { ev.preventDefault(); mostrar(actual - 1); }
        if (ev.key === 'ArrowRight') { ev.preventDefault(); mostrar(actual + 1); }
      });
      visor.addEventListener('close', () => { img.removeAttribute('src'); if (origen) origen.focus(); });
      let inicioX = null;
      img.addEventListener('pointerdown', (ev) => { inicioX = ev.clientX; });
      img.addEventListener('pointerup', (ev) => {
        if (inicioX === null) return;
        const dx = ev.clientX - inicioX; inicioX = null;
        if (Math.abs(dx) > 50) mostrar(actual + (dx < 0 ? 1 : -1));
      });
    }
  }

  const anio = document.querySelector('[data-anio]');
  if (anio) anio.textContent = String(new Date().getFullYear());
})();
