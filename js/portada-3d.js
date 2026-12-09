/* SUDECO Constructora — portada en 3D.
   El techo del logo se arma con ladrillos que suben y caen en su lugar, de abajo hacia arriba,
   como una obra. Después sigue el movimiento del ratón y los ladrillos se levantan un poco
   donde pasa el cursor. Clic en el techo para volver a construirlo.
   Usa Three.js desde jsDelivr. Si no hay internet, WebGL o se prefiere menos movimiento,
   se muestra el logo normal (o el techo ya armado, sin animación). */
(function () {
  'use strict';
  var figura = document.querySelector('[data-portada-logo]');
  var escena = document.querySelector('[data-escena]');
  var datos = window.SUDECO_TECHO;
  if (!figura || !escena || !datos) return;
  var reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ¿Hay WebGL? Si no, queda el logo normal.
  try {
    var prueba = document.createElement('canvas');
    if (!(prueba.getContext('webgl2') || prueba.getContext('webgl'))) return;
  } catch (e) { return; }

  // Primero la copia que viene con el sitio; si no se puede (por ejemplo al abrir el archivo
  // con doble clic), la de jsDelivr. Si ninguna carga, queda el logo normal.
  var local = new URL('vendor/three.module.min.js', document.currentScript ? document.currentScript.src : location.href).href;
  // Three.js pesa: se carga cuando la página ya terminó de abrir, para no atrasar lo primero que se ve.
  function cargar() {
  import(local)
    .catch(function () { return import('https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js'); })
    .then(iniciar)
    .catch(function () { /* sin 3D: queda el logo normal */ });
  }
  if (document.readyState === 'complete') setTimeout(cargar, 150);
  else window.addEventListener('load', function () { setTimeout(cargar, 150); }, { once: true });

  function iniciar(THREE) {
    // ---------- Ladrillos a partir del mapa ----------
    var filas = datos.mapa.split('|');
    var nFilas = datos.filas, nCols = datos.columnas;
    var ladrillos = [];
    for (var r = 0; r < filas.length; r++) {
      for (var c = 0; c < filas[r].length; c++) {
        var ch = filas[r].charAt(c);
        if (ch === '.') continue;
        var k = +ch;
        ladrillos.push({
          x: c - nCols / 2 + 0.5,
          y: nFilas / 2 - r - 0.5,
          fila: r,
          color: k,
          profundo: k <= 2 ? 1.5 : 0.9,          // el techo es más grueso que las ventanas
          retraso: 0, ox: 0, oy: 0, oz: 0, rx: 0, ry: 0, rz: 0,
          alza: 0
        });
      }
    }
    var total = ladrillos.length;

    // ---------- Three.js ----------
    var renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    } catch (e) { return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);
    var mundo = new THREE.Scene();
    var camara = new THREE.PerspectiveCamera(28, 2, 1, 1000);
    var grupo = new THREE.Group();
    mundo.add(grupo);

    mundo.add(new THREE.HemisphereLight(0xffffff, 0xcfd8c4, 2.1));
    var sol = new THREE.DirectionalLight(0xffffff, 2.4);
    sol.position.set(-40, 70, 90);
    mundo.add(sol);
    var contraluz = new THREE.DirectionalLight(0xe6f2d9, 0.8);
    contraluz.position.set(60, -20, 40);
    mundo.add(contraluz);

    var geometria = new THREE.BoxGeometry(0.88, 0.88, 1);
    var material = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.0 });
    var malla = new THREE.InstancedMesh(geometria, material, total);
    malla.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    var colores = datos.colores.map(function (hex) { return new THREE.Color(hex); });
    for (var i = 0; i < total; i++) malla.setColorAt(i, colores[ladrillos[i].color]);
    malla.instanceColor.needsUpdate = true;
    grupo.add(malla);

    escena.appendChild(renderer.domElement);
    figura.classList.add('tres-listo');
    // Si el teléfono descarta el 3D (por ejemplo al volver de otra app con poca memoria), vuelve el techo en imagen.
    renderer.domElement.addEventListener('webglcontextlost', function (ev) { ev.preventDefault(); figura.classList.remove('tres-listo'); visible = false; });
    renderer.domElement.addEventListener('webglcontextrestored', function () { figura.classList.add('tres-listo'); visible = true; ajustar(); });

    // ---------- Tamaño y cámara ----------
    function ajustar() {
      var w = escena.clientWidth, h = escena.clientHeight;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      camara.aspect = w / h;
      var mitad = THREE.MathUtils.degToRad(camara.fov / 2);
      var distAlto = (nFilas / 2 + 2) / Math.tan(mitad);
      var distAncho = (nCols / 2 + 1.5) / (Math.tan(mitad) * camara.aspect);
      camara.position.set(0, 0, Math.max(distAlto, distAncho));
      camara.lookAt(0, 0, 0);
      camara.updateProjectionMatrix();
      pedirCuadro();
    }

    // ---------- Construcción ----------
    var DURACION = 0.95, ESCALON = 1.55;   // segundos por ladrillo y tiempo total del barrido de abajo hacia arriba
    var inicio = 0, construido = false;
    function azar(a, b) { return a + Math.random() * (b - a); }
    function construir() {
      for (var i = 0; i < total; i++) {
        var l = ladrillos[i];
        l.retraso = ((nFilas - 1 - l.fila) / nFilas) * ESCALON + azar(0, 0.3);
        l.ox = azar(-7, 7); l.oy = -nFilas * 0.9 - azar(0, 18); l.oz = azar(-14, 10);
        l.rx = azar(-Math.PI, Math.PI); l.ry = azar(-Math.PI, Math.PI); l.rz = azar(-1.2, 1.2);
      }
      inicio = performance.now() / 1000;
      construido = false;
      pedirCuadro();
    }
    function suaveSalida(t) { return 1 - Math.pow(1 - t, 3); }
    function rebote(t) { var s = 1.4; t -= 1; return t * t * ((s + 1) * t + s) + 1; }

    // ---------- Ratón ----------
    var raton = { nx: 0, ny: 0, dentro: false, wx: 0, wy: 0 };
    var giroX = 0, giroY = 0;
    var plano = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
    var rayo = new THREE.Raycaster(), punto = new THREE.Vector2(), choque = new THREE.Vector3();
    var inversa = new THREE.Matrix4();
    function alMover(ev) {
      var caja = renderer.domElement.getBoundingClientRect();
      var px = (ev.clientX - caja.left) / caja.width, py = (ev.clientY - caja.top) / caja.height;
      raton.nx = Math.max(-1.4, Math.min(1.4, px * 2 - 1)); raton.ny = Math.max(-1.4, Math.min(1.4, py * 2 - 1));
      raton.dentro = px >= 0 && px <= 1 && py >= 0 && py <= 1;
      if (raton.dentro) {
        punto.set(raton.nx, -raton.ny);
        rayo.setFromCamera(punto, camara);
        grupo.updateMatrixWorld();
        inversa.copy(grupo.matrixWorld).invert();
        if (rayo.ray.intersectPlane(plano, choque)) { choque.applyMatrix4(inversa); raton.wx = choque.x; raton.wy = choque.y; }
      }
      pedirCuadro();
    }
    if (!reducido) {
      window.addEventListener('pointermove', alMover, { passive: true });
      renderer.domElement.addEventListener('pointerleave', function () { raton.dentro = false; pedirCuadro(); });
      renderer.domElement.addEventListener('click', construir);
    }

    // ---------- Cuadros ----------
    var objeto = new THREE.Object3D();
    var visible = true, pendiente = false;
    function pedirCuadro() { if (!pendiente && visible) { pendiente = true; requestAnimationFrame(cuadro); } }
    function cuadro(ms) {
      pendiente = false;
      var t = ms / 1000;
      var seguir = false;
      var listos = 0;

      // inclinación suave hacia el ratón (o un vaivén lento si no hay ratón)
      var objX = 0, objY = 0;
      if (!reducido) {
        if (raton.dentro || Math.abs(raton.nx) > 0) { objY = raton.nx * 0.32; objX = raton.ny * 0.18; }
        else { objY = Math.sin(t * 0.45) * 0.12; }
      }
      giroX += (objX - giroX) * 0.07; giroY += (objY - giroY) * 0.07;
      grupo.rotation.set(giroX, giroY, 0);
      if (Math.abs(objX - giroX) > 0.0005 || Math.abs(objY - giroY) > 0.0005) seguir = true;

      for (var i = 0; i < total; i++) {
        var l = ladrillos[i];
        var avance = reducido ? 1 : Math.min(1, Math.max(0, (t - inicio - l.retraso) / DURACION));
        if (avance >= 1) listos++;
        var p = rebote(avance), q = suaveSalida(avance), falta = 1 - q;
        // se levanta un poco donde pasa el cursor
        var objAlza = 0;
        if (!reducido && raton.dentro && construido) {
          var dx = l.x - raton.wx, dy = l.y - raton.wy;
          objAlza = 3.4 * Math.exp(-(dx * dx + dy * dy) / 60);
        }
        l.alza += (objAlza - l.alza) * 0.18;
        if (Math.abs(objAlza - l.alza) > 0.01) seguir = true;
        objeto.position.set(l.x + l.ox * falta, l.y + l.oy * (1 - p), l.oz * falta + l.alza);
        objeto.rotation.set(l.rx * falta, l.ry * falta, l.rz * falta);
        var s = avance <= 0 ? 0.0001 : 1;
        objeto.scale.set(s, s, l.profundo * s);
        objeto.updateMatrix();
        malla.setMatrixAt(i, objeto.matrix);
      }
      malla.instanceMatrix.needsUpdate = true;
      renderer.render(mundo, camara);

      if (listos < total) seguir = true;
      else if (!construido) { construido = true; }
      // sin ratón se mantiene el vaivén mientras la portada está a la vista
      if (!reducido && !raton.dentro && raton.nx === 0) seguir = true;
      if (seguir) pedirCuadro();
    }

    // Solo se dibuja cuando la portada está a la vista y la pestaña abierta.
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (entradas) {
        visible = entradas[0].isIntersecting && !document.hidden;
        if (visible) pedirCuadro();
      }, { threshold: 0.01 }).observe(escena);
    }
    document.addEventListener('visibilitychange', function () { visible = !document.hidden; if (visible) pedirCuadro(); });
    if ('ResizeObserver' in window) new ResizeObserver(ajustar).observe(escena);
    window.addEventListener('resize', ajustar);

    ajustar();
    if (reducido) { construido = true; pedirCuadro(); }
    else construir();
  }
})();
