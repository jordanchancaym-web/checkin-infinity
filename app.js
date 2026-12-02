/* Check-in Explore It — página de los guías.
 * Lista de pasajeros por salida, escaneo del QR del pasaporte (o del Infinity), marcado a mano, deshacer y cierre.
 * Todo lo importante (PIN, sesión, pases, key de ePassCard, hoja) vive en el servidor de Apps Script.
 * Esta página solo guarda el token de la sesión (24 h), nunca el PIN. */
(function () {
  'use strict';

  if (window.top !== window.self) {
    try { window.top.location.replace(window.location.href); } catch (e) { document.documentElement.style.display = 'none'; }
    return;
  }

  var API_URL = 'https://script.google.com/macros/s/AKfycbx-5qYx8HJObtiQ01mW_YWCet1yS4xEIA-6Tbkn3Xz1Lq91QjkPNllCUQBmcM8TXpFNQg/exec';
  var CLAVE_SESION = 'infinitySesion';
  var estado = { token: '', guia: '', salidas: [], lista: [] };
  var $ = function (id) { return document.getElementById(id); };

  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function leer(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function borrar(k) { try { localStorage.removeItem(k); } catch (e) {} }
  borrar('infinityPin');

  function nuevoError(m, c) { var e = new Error(m); e.codigo = c || ''; return e; }
  function llamar(fn) {
    var args = Array.prototype.slice.call(arguments, 1);
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var reloj = ctrl ? setTimeout(function () { ctrl.abort(); }, 30000) : null;
    return fetch(API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: fn, args: args }), credentials: 'omit', cache: 'no-store', redirect: 'follow',
      referrerPolicy: 'no-referrer', signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      return r.json().catch(function () { throw nuevoError('El servidor no respondió bien. Intenta otra vez.'); });
    }).then(function (j) {
      if (!j || !j.ok) throw nuevoError((j && j.error) || 'Algo falló. Intenta otra vez.', j && j.codigo);
      return j.datos;
    }, function (e) {
      if (e && typeof e.codigo === 'string') throw e;
      throw nuevoError('No hay conexión con el servidor. Revisa el internet e intenta otra vez.');
    }).finally(function () { if (reloj) clearTimeout(reloj); });
  }

  function el(tag, opciones, hijos) {
    var n = document.createElement(tag); opciones = opciones || {};
    if (opciones.clase) n.className = opciones.clase;
    if (opciones.texto !== undefined) n.textContent = opciones.texto;
    if (opciones.attrs) Object.keys(opciones.attrs).forEach(function (k) { n.setAttribute(k, opciones.attrs[k]); });
    (hijos || []).forEach(function (h) { if (h) n.appendChild(h); });
    return n;
  }
  function vaciar(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function mostrar(id, si) { $(id).classList.toggle('oculto', !si); }
  function cargando(si, texto) { $('cargandoTexto').textContent = texto || 'Un momento…'; mostrar('cargando', si); }
  var relojOk = null;
  function error(e) {
    mostrar('ok', false);
    if (!e) { mostrar('error', false); return; }
    if (e.codigo === 'SESION') cerrarSesionLocal();
    $('error').textContent = e.message || String(e); mostrar('error', true); window.scrollTo(0, 0);
  }
  function exito(texto, sello) {
    mostrar('error', false);
    var caja = $('ok'); vaciar(caja);
    if (sello) caja.appendChild(el('img', { attrs: { src: sello, alt: '' } }));
    caja.appendChild(el('span', { texto: texto }));
    mostrar('ok', true);
    if (relojOk) clearTimeout(relojOk);
    relojOk = setTimeout(function () { mostrar('ok', false); }, 6000);
  }
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function partes(f) { var m = String(f || '').match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? { d: +m[1], m: +m[2], a: m[3] } : null; }
  /** «09/01/2027 al 10/01/2027» → «9 – 10 ene 2027» */
  function fechaBonita(f) {
    var t = String(f || '').split(' al '), a = partes(t[0]), b = partes(t[1]);
    if (!a) return String(f || '');
    if (!b) return a.d + ' ' + MESES[a.m - 1] + ' ' + a.a;
    if (a.m === b.m && a.a === b.a) return a.d + ' – ' + b.d + ' ' + MESES[a.m - 1] + ' ' + a.a;
    return a.d + ' ' + MESES[a.m - 1] + ' – ' + b.d + ' ' + MESES[b.m - 1] + ' ' + b.a;
  }

  /* ---------- sesión ---------- */
  function cerrarSesionLocal() {
    borrar(CLAVE_SESION);
    estado.token = ''; estado.guia = '';
    $('quien').textContent = 'Explore It'; mostrar('salir', false); mostrar('cifras', false);
    $('titulo').textContent = 'Check-in de guías'; $('subtitulo').textContent = 'Entra con tu PIN.';
    mostrar('pantallaSalida', false); mostrar('pantallaPin', true); $('pin').value = '';
  }
  function abrirSesion(token, r) {
    estado.token = token; estado.guia = r.guia; estado.salidas = r.salidas || [];
    guardar(CLAVE_SESION, token);
    $('quien').textContent = 'Guía: ' + r.guia; mostrar('salir', true);
    var sel = $('salida'); vaciar(sel);
    estado.salidas.forEach(function (s) {
      sel.appendChild(el('option', { texto: (s.internacional ? '✈️ ' : '') + s.viaje + ' · ' + fechaBonita(s.fecha), attrs: { value: s.id } }));
    });
    var guardada = leer('infinitySalida');
    if (guardada && estado.salidas.some(function (s) { return s.id === guardada; })) sel.value = guardada;
    mostrar('sinSalidas', !estado.salidas.length);
    mostrar('acciones', estado.salidas.length > 0);
    mostrar('pantallaPin', false); mostrar('pantallaSalida', true);
    if (estado.salidas.length) cargarLista(); else { $('titulo').textContent = 'Sin salidas hoy'; $('subtitulo').textContent = ''; }
  }
  function salidaActual() { var id = $('salida').value; return estado.salidas.filter(function (s) { return s.id === id; })[0]; }

  $('entrar').addEventListener('click', function () {
    var pin = $('pin').value.trim(); if (!pin) return;
    error(); cargando(true, 'Entrando…');
    llamar('entrar', pin).then(function (r) { $('pin').value = ''; abrirSesion(r.token, r); })
      .catch(error).finally(function () { cargando(false); });
  });
  $('pin').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') $('entrar').click(); });
  $('salir').addEventListener('click', function () {
    var t = estado.token; cerrarSesionLocal(); error();
    if (t) llamar('salir', t).catch(function () {});
  });
  $('salida').addEventListener('change', function () { guardar('infinitySalida', $('salida').value); error(); cargarLista(); });

  /* ---------- lista de pasajeros ---------- */
  function cargarLista(silencioso) {
    var s = salidaActual(); if (!s) return Promise.resolve();
    $('titulo').textContent = s.viaje; $('subtitulo').textContent = fechaBonita(s.fecha);
    if (!silencioso) cargando(true, 'Cargando la lista…');
    return llamar('pasajeros', estado.token, s.id).then(function (lista) {
      estado.lista = lista; pintarLista();
    }).catch(error).finally(function () { if (!silencioso) cargando(false); });
  }

  function pintarLista() {
    var lista = estado.lista, caja = $('lista'); vaciar(caja);
    var ok = lista.filter(function (p) { return p.estado === 'Asistió'; }).length;
    var ns = lista.filter(function (p) { return p.estado === 'No show'; }).length;
    var pend = lista.length - ok - ns;
    $('cOk').textContent = ok; $('cPend').textContent = pend; $('cNs').textContent = ns; mostrar('cifras', true);
    $('cuentaLista').textContent = lista.length + (lista.length === 1 ? ' en la lista' : ' en la lista');
    mostrar('listaVacia', !lista.length);
    var cerrada = lista.length > 0 && pend === 0 && ns > 0;
    mostrar('cerrarSalida', lista.length > 0 && pend > 0);
    $('salidaCerrada').textContent = cerrada ? 'Salida cerrada: ' + ok + ' asistieron y ' + ns + ' quedaron como no show. Ya está guardado en la hoja.' : '';
    mostrar('salidaCerrada', cerrada);
    lista.forEach(function (p) {
      var etiqueta, clase = '';
      if (p.sinPasaporte) { etiqueta = 'Sin pasaporte: falta su cédula o WhatsApp en la hoja'; }
      else if (p.infinity) { etiqueta = '∞ Infinity · ' + p.previos + (p.previos === 1 ? ' viaje' : ' viajes'); clase = 'infinity'; }
      else if (p.previos === 0) { etiqueta = 'Primer viaje con Explore It'; clase = 'primero'; }
      else if (p.previos >= 4) { etiqueta = 'Frecuente · ' + p.previos + ' viajes'; clase = 'frecuente'; }
      else { etiqueta = p.previos + (p.previos === 1 ? ' viaje' : ' viajes'); }
      if (!p.sinPasaporte && !p.pasaporteAbierto) etiqueta += ' · aún no abre su pasaporte';
      var est = p.estado === 'Asistió' ? ['ok', 'Asistió'] : (p.estado === 'No show' ? ['ns', 'No show'] : ['pend', 'Pendiente']);
      var ini = p.nombre.split(/\s+/).filter(function (w) { return w.length > 2; }).slice(0, 2).map(function (w) { return w.charAt(0).toUpperCase(); }).join('');
      var fila = el('button', { clase: 'pasajero', attrs: { type: 'button' } }, [
        el('span', { clase: 'inicial', texto: ini }),
        el('span', { clase: 'pasajero-datos' }, [el('b', { texto: p.nombre }), el('span', { clase: clase, texto: etiqueta })]),
        el('span', { clase: 'estado ' + est[0], texto: est[1] })
      ]);
      fila.addEventListener('click', function () { tocarPasajero(p); });
      caja.appendChild(fila);
    });
  }

  /* ---------- opciones de un pasajero (al tocar su nombre) ---------- */
  var elegido = null;
  function tocarPasajero(p) {
    elegido = p;
    $('accNombre').textContent = p.nombre;
    $('accDetalle').textContent = p.estado === 'Asistió' ? 'Ya está marcado como asistió.' :
      (p.sinPasaporte ? 'No tiene pasaporte: falta su cédula o WhatsApp en la hoja.' :
      (p.pasaporteAbierto ? 'Ya tiene su pasaporte abierto.' : 'Todavía no abre su pasaporte: muéstrale el QR.'));
    mostrar('accMarcar', p.estado !== 'Asistió');
    mostrar('accDeshacer', p.estado === 'Asistió');
    mostrar('accQR', !p.sinPasaporte);
    mostrar('accFisico', !p.sinPasaporte);
    mostrar('hojaAcciones', true);
  }
  function cerrarAcciones() { mostrar('hojaAcciones', false); }
  $('accCancelar').addEventListener('click', cerrarAcciones);
  $('hojaAcciones').addEventListener('click', function (e) { if (e.target === $('hojaAcciones')) cerrarAcciones(); });
  $('accMarcar').addEventListener('click', function () {
    var s = salidaActual(), p = elegido; if (!s || !p) return;
    cerrarAcciones(); error(); cargando(true, 'Registrando…');
    llamar('marcar', estado.token, s.id, p.fila).then(function (r) {
      exito(r.mensaje, r.sello);
      if (r.nuevo) mostrarQR(r.fila, true);
      return cargarLista(true);
    }).catch(error).finally(function () { cargando(false); });
  });
  $('accDeshacer').addEventListener('click', function () {
    var s = salidaActual(), p = elegido; if (!s || !p) return;
    cerrarAcciones(); error(); cargando(true, 'Deshaciendo…');
    llamar('desmarcar', estado.token, s.id, p.fila).then(function (r) { exito(r.mensaje); return cargarLista(true); })
      .catch(error).finally(function () { cargando(false); });
  });
  $('accQR').addEventListener('click', function () { var p = elegido; cerrarAcciones(); if (p) mostrarQR(p.fila, false); });

  /* ---------- sellos del pasaporte físico (los pasa el guía al digital) ---------- */
  var fis = { fila: 0, sellos: [] };
  $('accFisico').addEventListener('click', function () {
    var s = salidaActual(), p = elegido; if (!s || !p) return;
    cerrarAcciones(); error(); cargando(true, 'Abriendo sus sellos…');
    llamar('sellosFisicos', estado.token, s.id, p.fila).then(function (r) {
      fis.fila = p.fila; fis.sellos = r.sellos;
      $('fisNombre').textContent = r.nombre;
      $('fisCanje').textContent = r.canje ? 'Última vez: ' + r.canje : '';
      pintarFisicos();
      mostrar('hojaFisico', true);
    }).catch(error).finally(function () { cargando(false); });
  });
  function pintarFisicos() {
    var g = $('fisGrid'); vaciar(g);
    fis.sellos.forEach(function (x) {
      var b = el('button', { clase: 'fis-sello' + (x.digital ? ' digital' : '') + (x.fisico ? ' elegido' : ''),
        attrs: { type: 'button', 'aria-pressed': String(!!x.fisico), 'aria-label': x.nombre } }, [
        el('img', { attrs: { src: x.img, alt: '', loading: 'lazy' } }),
        el('span', { texto: x.digital ? 'Ya en digital' : x.nombre })
      ]);
      if (x.digital) b.disabled = true;
      else b.addEventListener('click', function () { x.fisico = !x.fisico; pintarFisicos(); });
      g.appendChild(b);
    });
    var n = fis.sellos.filter(function (x) { return x.fisico; }).length;
    $('fisGuardar').textContent = n ? 'Guardar ' + n + (n === 1 ? ' sello' : ' sellos') : 'Guardar (ninguno)';
  }
  function cerrarFisico() { mostrar('hojaFisico', false); }
  $('fisCancelar').addEventListener('click', cerrarFisico);
  $('hojaFisico').addEventListener('click', function (e) { if (e.target === $('hojaFisico')) cerrarFisico(); });
  $('fisGuardar').addEventListener('click', function () {
    var s = salidaActual(); if (!s) return;
    var indices = fis.sellos.filter(function (x) { return x.fisico; }).map(function (x) { return x.i; }).join(',');
    cerrarFisico(); error(); cargando(true, 'Guardando sus sellos…');
    llamar('canjearSellos', estado.token, s.id, fis.fila, indices).then(function (r) { exito(r.mensaje); })
      .catch(error).finally(function () { cargando(false); });
  });

  /* ---------- QR del pasaporte para que el pasajero lo abra en su celular ---------- */
  function dibujarQR(canvas, texto) {
    if (typeof window.qrcode !== 'function') return false;
    var qr = window.qrcode(0, 'M'); qr.addData(texto); qr.make();
    var n = qr.getModuleCount(), margen = 2, total = n + margen * 2, lado = canvas.width, celda = lado / total;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, lado, lado); ctx.fillStyle = '#1D1340';
    for (var f = 0; f < n; f++) for (var c = 0; c < n; c++) {
      if (qr.isDark(f, c)) ctx.fillRect(Math.floor((c + margen) * celda), Math.floor((f + margen) * celda), Math.ceil(celda), Math.ceil(celda));
    }
    return true;
  }
  function mostrarQR(fila, primeraVez) {
    var s = salidaActual(); if (!s) return;
    cargando(true, 'Preparando su pasaporte…');
    llamar('qrPasaporte', estado.token, s.id, fila).then(function (r) {
      if (!dibujarQR($('qrCanvas'), r.link)) { error('No cargó el generador de QR. Revisa el internet.'); return; }
      $('qrTitulo').textContent = (primeraVez ? '¡Bienvenido, ' : 'Pasaporte de ') + r.nombre.split(/\s+/)[0] + (primeraVez ? '!' : '');
      $('qrId').textContent = r.id;
      mostrar('hojaQR', true);
    }).catch(error).finally(function () { cargando(false); });
  }
  $('qrListo').addEventListener('click', function () {
    mostrar('hojaQR', false);
    var ctx = $('qrCanvas').getContext('2d'); ctx.clearRect(0, 0, $('qrCanvas').width, $('qrCanvas').height);
  });

  function registrarCodigo(codigo) {
    var s = salidaActual(); if (!s || !codigo) return;
    error(); cargando(true, 'Registrando…');
    llamar('checkin', estado.token, s.id, codigo).then(function (r) {
      exito(r.mensaje, r.sello); $('codigo').value = '';
      if (r.nuevo && r.fila) mostrarQR(r.fila, true);
      return cargarLista(true);
    }).catch(error).finally(function () { cargando(false); });
  }
  $('buscar').addEventListener('click', function () { registrarCodigo($('codigo').value.trim()); });
  $('codigo').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') $('buscar').click(); });

  $('cerrarSalida').addEventListener('click', function () {
    var s = salidaActual(); if (!s) return;
    var pend = estado.lista.filter(function (p) { return p.estado !== 'Asistió' && p.estado !== 'No show'; }).length;
    if (!window.confirm('¿Cerrar la salida? ' + pend + (pend === 1 ? ' pasajero queda' : ' pasajeros quedan') + ' como no show.')) return;
    error(); cargando(true, 'Cerrando la salida…');
    llamar('cerrarSalida', estado.token, s.id).then(function (r) {
      exito('Salida cerrada: ' + r.asistieron + ' asistieron y ' + r.noShow + ' no show.'); return cargarLista(true);
    }).catch(error).finally(function () { cargando(false); });
  });

  /* ---------- cámara en vivo ---------- */
  var cam = { stream: null, activo: false, detector: null };
  function textoDelQR(t) {
    t = String(t || '');
    var exp = t.match(/EXP-?\d{1,6}/i); if (exp) return exp[0].toUpperCase();
    var itp = t.match(/ITP\s?\d{2}\s?-?\s?\d{1,3}/i); if (itp) return itp[0].replace(/\s/g, '').toUpperCase();
    var uid = t.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i); if (uid) return uid[0];
    return t.slice(0, 60);
  }
  function abrirCamara() {
    error();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { tomarFoto(); return; }
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } })
      .then(function (stream) {
        cam.stream = stream; cam.activo = true;
        var v = $('video'); v.srcObject = stream; mostrar('camara', true); return v.play();
      })
      .then(function () {
        cam.detector = null;
        if ('BarcodeDetector' in window) { try { cam.detector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { cam.detector = null; } }
        buscarEnVideo();
      })
      .catch(function () { cerrarCamara(); error('No pude abrir la cámara. Revisa el permiso de cámara o toca «Toma una foto del QR».'); });
  }
  function cerrarCamara() {
    cam.activo = false;
    if (cam.stream) { cam.stream.getTracks().forEach(function (t) { t.stop(); }); cam.stream = null; }
    $('video').srcObject = null; mostrar('camara', false);
  }
  function otraVuelta() { if (cam.activo) setTimeout(function () { requestAnimationFrame(buscarEnVideo); }, 120); }
  function buscarEnVideo() {
    if (!cam.activo) return;
    var v = $('video');
    if (v.readyState < 2 || !v.videoWidth) { otraVuelta(); return; }
    if (cam.detector) {
      cam.detector.detect(v).then(function (r) { if (r && r[0] && r[0].rawValue) qrEncontrado(r[0].rawValue); else otraVuelta(); })
        .catch(function () { cam.detector = null; otraVuelta(); });
      return;
    }
    if (typeof window.jsQR !== 'function') { otraVuelta(); return; }
    var esc = Math.min(1, 800 / Math.max(v.videoWidth, v.videoHeight));
    var w = Math.round(v.videoWidth * esc), h = Math.round(v.videoHeight * esc);
    var c = $('lienzo'); c.width = w; c.height = h;
    var ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(v, 0, 0, w, h);
    var r = window.jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'dontInvert' });
    if (r && r.data) qrEncontrado(r.data); else otraVuelta();
  }
  function qrEncontrado(texto) {
    cerrarCamara();
    if (navigator.vibrate) { try { navigator.vibrate(80); } catch (e) {} }
    registrarCodigo(textoDelQR(texto));
  }
  $('escanear').addEventListener('click', abrirCamara);
  $('cerrarCamara').addEventListener('click', cerrarCamara);
  document.addEventListener('visibilitychange', function () { if (document.hidden && cam.activo) cerrarCamara(); });

  /* ---------- plan B: foto ---------- */
  function tomarFoto() { error(); $('foto').value = ''; $('foto').click(); }
  $('tomarFoto').addEventListener('click', tomarFoto);
  $('foto').addEventListener('change', function () {
    var f = $('foto').files[0]; if (!f) return;
    if (typeof window.jsQR !== 'function') { error('No cargó el lector de QR. Revisa el internet o escribe el código.'); return; }
    cargando(true, 'Leyendo el QR…');
    var img = new Image();
    img.onload = function () {
      var texto = null;
      [1600, 1000, 2400].some(function (max) {
        var esc = Math.min(1, max / Math.max(img.width, img.height));
        var w = Math.round(img.width * esc), h = Math.round(img.height * esc);
        var c = $('lienzo'); c.width = w; c.height = h;
        var ctx = c.getContext('2d', { willReadFrequently: true }); ctx.drawImage(img, 0, 0, w, h);
        var r = window.jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: 'attemptBoth' });
        if (r && r.data) { texto = r.data; return true; } return false;
      });
      URL.revokeObjectURL(img.src); cargando(false);
      if (texto) registrarCodigo(textoDelQR(texto));
      else error('No pude leer el QR. Acércate más, que se vea entero y sin reflejo, o escribe el código.');
    };
    img.onerror = function () { cargando(false); error('No pude abrir la foto. Intenta otra vez.'); };
    img.src = URL.createObjectURL(f);
  });

  /* ---------- inicio ---------- */
  var tokenGuardado = leer(CLAVE_SESION);
  if (tokenGuardado) {
    cargando(true, 'Entrando…');
    llamar('sesion', tokenGuardado).then(function (r) { abrirSesion(tokenGuardado, r); })
      .catch(function (e) {
        if (e.codigo === 'SESION') { cerrarSesionLocal(); return; }
        mostrar('pantallaPin', true); error(e);
      })
      .finally(function () { cargando(false); });
  } else {
    mostrar('pantallaPin', true);
  }
})();
