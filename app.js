/* Check-in Infinity Travel Pass 2027 (Explore It) — página de los guías.
 * Todo lo que importa (PIN, sesión, pases, key de ePassCard, registro) vive en el servidor de Apps Script.
 * Esta página solo guarda en el celular el token de la sesión (24 h), nunca el PIN. */
(function () {
  'use strict';

  // No dejar que otra página la muestre dentro de un marco (clickjacking).
  if (window.top !== window.self) {
    try { window.top.location.replace(window.location.href); } catch (e) { document.documentElement.style.display = 'none'; }
    return;
  }

  var API_URL = 'https://script.google.com/macros/s/AKfycbx-5qYx8HJObtiQ01mW_YWCet1yS4xEIA-6Tbkn3Xz1Lq91QjkPNllCUQBmcM8TXpFNQg/exec';
  var CLAVE_SESION = 'infinitySesion';

  var estado = { token: '', guia: '', salidas: [], socio: null, acomp: 0 };
  var $ = function (id) { return document.getElementById(id); };

  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function leer(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function borrar(k) { try { localStorage.removeItem(k); } catch (e) {} }
  borrar('infinityPin'); // la versión anterior guardaba el PIN: se borra

  function nuevoError(mensaje, codigo) { var e = new Error(mensaje); e.codigo = codigo || ''; return e; }

  /** Llama al servidor. Sin cookies (credentials: 'omit'), así no importa qué cuentas de Google tenga el celular. */
  function llamar(fn) {
    var args = Array.prototype.slice.call(arguments, 1);
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var reloj = ctrl ? setTimeout(function () { ctrl.abort(); }, 30000) : null;
    return fetch(API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify({ fn: fn, args: args }),
      credentials: 'omit', cache: 'no-store', redirect: 'follow', referrerPolicy: 'no-referrer',
      signal: ctrl ? ctrl.signal : undefined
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

  function cargando(si, texto) { $('cargandoTexto').textContent = texto || 'Un momento…'; $('cargando').classList.toggle('oculto', !si); }
  function error(e) {
    var caja = $('error');
    if (!e) { caja.classList.add('oculto'); return; }
    if (e.codigo === 'SESION') { cerrarSesionLocal(); }
    caja.textContent = (e && e.message) ? e.message : String(e);
    caja.classList.remove('oculto'); window.scrollTo(0, 0);
  }
  function mostrar(id) {
    ['pantallaPin', 'pantallaEscaneo', 'pantallaSocio', 'pantallaExito'].forEach(function (p) { $(p).classList.toggle('oculto', p !== id); });
    if (id === 'pantallaSocio') $('pantallaEscaneo').classList.remove('oculto');
    window.scrollTo(0, 0);
  }
  function salidaElegida() { var id = $('salida').value; return estado.salidas.filter(function (s) { return s.id === id; })[0]; }
  function vaciar(el) { while (el.firstChild) el.removeChild(el.firstChild); }

  /* ---------- Sesión ---------- */
  function cerrarSesionLocal() {
    borrar(CLAVE_SESION);
    estado.token = ''; estado.guia = ''; estado.socio = null;
    $('quien').textContent = 'Explore It · 2027'; $('salir').classList.add('oculto');
    $('pin').value = '';
    mostrar('pantallaPin');
  }

  function abrirSesion(token, r) {
    estado.token = token; estado.guia = r.guia; estado.salidas = r.salidas || [];
    guardar(CLAVE_SESION, token);
    $('quien').textContent = 'Guía: ' + r.guia; $('salir').classList.remove('oculto');
    var sel = $('salida'); vaciar(sel);
    estado.salidas.forEach(function (s) {
      var o = document.createElement('option'); o.value = s.id;
      o.textContent = (s.internacional ? '✈️ ' : '') + s.viaje + ' · ' + s.fecha; sel.appendChild(o);
    });
    var guardada = leer('infinitySalida');
    if (guardada && estado.salidas.some(function (s) { return s.id === guardada; })) sel.value = guardada;
    $('sinSalidas').classList.toggle('oculto', estado.salidas.length > 0);
    mostrar('pantallaEscaneo');
  }

  $('entrar').addEventListener('click', function () {
    var pin = $('pin').value.trim(); if (!pin) return;
    error(); cargando(true, 'Entrando…');
    llamar('entrar', pin).then(function (r) {
      $('pin').value = '';
      abrirSesion(r.token, r);
    }).catch(function (e) { error(e); }).finally(function () { cargando(false); });
  });
  $('pin').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') $('entrar').click(); });
  $('salir').addEventListener('click', function () {
    var t = estado.token;
    cerrarSesionLocal(); error();
    if (t) llamar('salir', t).catch(function () {});
  });
  $('salida').addEventListener('change', function () { guardar('infinitySalida', $('salida').value); if (estado.socio) pintarSocio(estado.socio); });

  /* ---------- Escanear con la cámara en vivo ---------- */
  var cam = { stream: null, activo: false, detector: null };

  function codigoDelQR(texto) {
    texto = String(texto || '');
    var itp = texto.match(/ITP\s?\d{2}\s?-?\s?\d{1,3}/i);
    if (itp) return itp[0].replace(/\s/g, '').toUpperCase();
    var uid = texto.match(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i);
    if (uid) return uid[0];
    return texto.slice(0, 60);
  }

  function abrirCamara() {
    error();
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { tomarFoto(); return; }
    navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } })
      .then(function (stream) {
        cam.stream = stream; cam.activo = true;
        var v = $('video'); v.srcObject = stream;
        $('camara').classList.remove('oculto');
        return v.play();
      })
      .then(function () {
        cam.detector = null;
        if ('BarcodeDetector' in window) {
          try { cam.detector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (e) { cam.detector = null; }
        }
        buscarEnVideo();
      })
      .catch(function () {
        cerrarCamara();
        error('No pude abrir la cámara. Revisa que la página tenga permiso de cámara, o toca «Toma una foto del QR».');
      });
  }

  function cerrarCamara() {
    cam.activo = false;
    if (cam.stream) { cam.stream.getTracks().forEach(function (t) { t.stop(); }); cam.stream = null; }
    $('video').srcObject = null;
    $('camara').classList.add('oculto');
  }

  function otraVuelta() { if (cam.activo) setTimeout(function () { requestAnimationFrame(buscarEnVideo); }, 120); }

  function buscarEnVideo() {
    if (!cam.activo) return;
    var v = $('video');
    if (v.readyState < 2 || !v.videoWidth) { otraVuelta(); return; }
    if (cam.detector) {
      cam.detector.detect(v).then(function (r) {
        if (r && r[0] && r[0].rawValue) qrEncontrado(r[0].rawValue); else otraVuelta();
      }).catch(function () { cam.detector = null; otraVuelta(); });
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
    var c = codigoDelQR(texto);
    $('codigo').value = c;
    buscar(c);
  }

  $('escanear').addEventListener('click', abrirCamara);
  $('cerrarCamara').addEventListener('click', cerrarCamara);
  document.addEventListener('visibilitychange', function () { if (document.hidden && cam.activo) cerrarCamara(); });

  /* ---------- Plan B: foto con la cámara + jsQR ---------- */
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
      if (texto) { var c = codigoDelQR(texto); $('codigo').value = c; buscar(c); }
      else error('No pude leer el QR. Acércate más, que se vea entero y sin reflejo, o escribe el código que sale debajo.');
    };
    img.onerror = function () { cargando(false); error('No pude abrir la foto. Intenta otra vez.'); };
    img.src = URL.createObjectURL(f);
  });

  /* ---------- Buscar socio ---------- */
  function buscar(codigo) {
    error(); if (!codigo) return;
    cargando(true, 'Buscando al socio…');
    llamar('buscarSocio', estado.token, codigo).then(function (s) {
      estado.socio = s; estado.acomp = 0; $('acomp').textContent = '0';
      pintarSocio(s); mostrar('pantallaSocio');
    }).catch(error).finally(function () { cargando(false); });
  }
  $('buscar').addEventListener('click', function () { buscar($('codigo').value.trim()); });
  $('codigo').addEventListener('keydown', function (ev) { if (ev.key === 'Enter') $('buscar').click(); });

  function pintarSocio(s) {
    $('sNombre').textContent = s.nombre || '(sin nombre)';
    $('sCodigo').textContent = s.codigo + (s.vigencia ? ' · vigente hasta ' + s.vigencia : '');
    var bien = s.activo && s.vigente;
    $('sEstado').textContent = !s.activo ? 'Desactivado' : (!s.vigente ? 'Vencido' : 'Activo');
    $('sEstado').className = 'estado ' + (bien ? 'ok' : 'mal');
    $('sViajes').textContent = '🏔️ ' + s.viajes + (s.viajes === 1 ? ' viaje' : ' viajes');
    $('sInter').textContent = '✈️ ' + s.internacionales + (s.internacionales === 1 ? ' internacional ' : ' internacionales ') + (s.paises && s.paises !== '-' ? s.paises : '');
    $('sInvitados').textContent = '👥 ' + s.invitados + (s.invitados === 1 ? ' acompañante' : ' acompañantes');
    var sal = salidaElegida();
    var ya = sal && (s.yaRegistrado || []).indexOf(sal.id) >= 0;
    $('sYa').textContent = ya ? 'Este socio ya tiene registrado ' + sal.viaje + '. No hace falta volver a registrarlo.' : '';
    $('sYa').classList.toggle('oculto', !ya);
    $('registrar').disabled = !bien || ya || !sal;
    $('registrar').textContent = sal ? 'Registrar: ' + sal.viaje : 'Elige la salida arriba';
  }
  $('menos').addEventListener('click', function () { estado.acomp = Math.max(0, estado.acomp - 1); $('acomp').textContent = estado.acomp; });
  $('mas').addEventListener('click', function () { estado.acomp = Math.min(20, estado.acomp + 1); $('acomp').textContent = estado.acomp; });
  $('otro').addEventListener('click', function () { estado.socio = null; $('codigo').value = ''; error(); mostrar('pantallaEscaneo'); });

  /* ---------- Registrar y deshacer ---------- */
  $('registrar').addEventListener('click', function () {
    var sal = salidaElegida(); if (!sal || !estado.socio) return;
    error(); cargando(true, 'Registrando el viaje…');
    $('registrar').disabled = true;
    llamar('registrarViaje', estado.token, estado.socio.codigo, sal.id, estado.acomp).then(function (r) {
      var n = r.internacional ? r.despues.internacionales : r.despues.viajes;
      $('eTexto').textContent = (r.nombre || 'El socio') + ' ya suma ' + r.salida + '. Ahora lleva:';
      $('eNumero').textContent = n + (r.internacional ? (n === 1 ? ' internacional' : ' internacionales') : (n === 1 ? ' viaje' : ' viajes'));
      var det = [];
      if (r.internacional && r.despues.paises) det.push('Países: ' + r.despues.paises);
      var na = r.despues.invitados - r.antes.invitados;
      if (na > 0) det.push('+' + na + (na === 1 ? ' acompañante' : ' acompañantes') + ' (total ' + r.despues.invitados + ')');
      $('eDetalle').textContent = det.join(' · ');
      $('deshacer').disabled = false; $('deshacer').textContent = 'Deshacer este registro';
      mostrar('pantallaExito');
    }).catch(function (e) { $('registrar').disabled = false; error(e); }).finally(function () { cargando(false); });
  });
  $('deshacer').addEventListener('click', function () {
    if (!estado.socio || !window.confirm('¿Deshacer el último registro de ' + estado.socio.nombre + '?')) return;
    error(); cargando(true, 'Deshaciendo…');
    llamar('deshacerUltimo', estado.token, estado.socio.codigo).then(function (r) {
      $('deshacer').disabled = true; $('deshacer').textContent = 'Registro deshecho';
      $('eTexto').textContent = 'Se deshizo el registro de ' + r.salida + '.'; $('eNumero').textContent = '↩️'; $('eDetalle').textContent = '';
    }).catch(error).finally(function () { cargando(false); });
  });
  $('siguiente').addEventListener('click', function () { estado.socio = null; $('codigo').value = ''; error(); mostrar('pantallaEscaneo'); });

  /* ---------- Inicio ---------- */
  var tokenGuardado = leer(CLAVE_SESION);
  if (tokenGuardado) {
    cargando(true, 'Entrando…');
    llamar('sesion', tokenGuardado).then(function (r) { abrirSesion(tokenGuardado, r); })
      .catch(function (e) {
        if (e.codigo === 'SESION') { cerrarSesionLocal(); return; }
        mostrar('pantallaPin'); error(e); // sin internet: se queda la sesión guardada para cuando vuelva
      })
      .finally(function () { cargando(false); });
  } else {
    mostrar('pantallaPin');
  }
})();
