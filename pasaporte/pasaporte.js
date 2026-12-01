/* Pasaporte Explore It — la página de cada viajero.
 * Se abre con su link secreto (?t=...). Todo lo importante vive en el servidor de Apps Script;
 * esta página no guarda nada más que ese link, para volver a abrirlo desde el ícono del celular. */
(function () {
  'use strict';

  if (window.top !== window.self) {
    try { window.top.location.replace(window.location.href); } catch (e) { document.documentElement.style.display = 'none'; }
    return;
  }

  var API_URL = 'https://script.google.com/macros/s/AKfycbx-5qYx8HJObtiQ01mW_YWCet1yS4xEIA-6Tbkn3Xz1Lq91QjkPNllCUQBmcM8TXpFNQg/exec';
  var WHATSAPP_EXPLOREIT = '593960800480';
  var $ = function (id) { return document.getElementById(id); };
  var datos = null;
  var tipoSellos = 'Nacional';

  function guardar(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function leer(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }

  var token = '';
  try { token = (new URLSearchParams(window.location.search).get('t') || '').trim(); } catch (e) { token = ''; }
  if (token) guardar('pasaporteToken', token); else token = leer('pasaporteToken');

  /* ---------- utilidades ---------- */
  function el(tag, opciones, hijos) {
    var n = document.createElement(tag);
    opciones = opciones || {};
    if (opciones.clase) n.className = opciones.clase;
    if (opciones.texto !== undefined) n.textContent = opciones.texto;
    if (opciones.attrs) Object.keys(opciones.attrs).forEach(function (k) { n.setAttribute(k, opciones.attrs[k]); });
    if (opciones.estilo) Object.keys(opciones.estilo).forEach(function (k) { n.style.setProperty(k, opciones.estilo[k]); });
    (hijos || []).forEach(function (h) { if (h) n.appendChild(h); });
    return n;
  }
  function svg(d, color, tam) {
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('width', tam || 20); s.setAttribute('height', tam || 20); s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('fill', 'none'); s.setAttribute('stroke', color); s.setAttribute('stroke-width', '2.4');
    s.setAttribute('stroke-linecap', 'round'); s.setAttribute('stroke-linejoin', 'round'); s.setAttribute('aria-hidden', 'true');
    d.split('|').forEach(function (p) { var e = document.createElementNS(ns, 'path'); e.setAttribute('d', p); s.appendChild(e); });
    return s;
  }
  function vaciar(n) { while (n.firstChild) n.removeChild(n.firstChild); }
  function mostrar(id, si) { $(id).classList.toggle('oculto', !si); }
  function estado(texto) { if (texto) { $('estadoTexto').textContent = texto; mostrar('estado', true); } else mostrar('estado', false); }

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
      throw nuevoError('No hay conexión. Revisa el internet e intenta otra vez.');
    }).finally(function () { if (reloj) clearTimeout(reloj); });
  }

  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  function partes(f) { var m = String(f || '').match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? { d: +m[1], m: +m[2], a: m[3] } : null; }
  /** «09/01/2027 al 10/01/2027» → «9 – 10 ene 2027» */
  function fechaBonita(f) {
    var trozos = String(f || '').split(' al ');
    var a = partes(trozos[0]), b = partes(trozos[1]);
    if (!a) return String(f || '');
    if (!b) return a.d + ' ' + MESES[a.m - 1] + ' ' + a.a;
    if (a.m === b.m && a.a === b.a) return a.d + ' – ' + b.d + ' ' + MESES[a.m - 1] + ' ' + a.a;
    if (a.a === b.a) return a.d + ' ' + MESES[a.m - 1] + ' – ' + b.d + ' ' + MESES[b.m - 1] + ' ' + a.a;
    return a.d + ' ' + MESES[a.m - 1] + ' ' + a.a + ' – ' + b.d + ' ' + MESES[b.m - 1] + ' ' + b.a;
  }
  function giro(clave) { var h = 0; for (var i = 0; i < clave.length; i++) h = (h * 31 + clave.charCodeAt(i)) % 997; return (h % 15) - 7; }
  function iniciales(nombre) {
    return String(nombre || '').split(/\s+/).filter(function (w) { return w.length > 1; }).slice(0, 2)
      .map(function (w) { return w.charAt(0).toUpperCase(); }).join('');
  }
  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

  function dibujarQR(canvas, texto) {
    if (typeof window.qrcode !== 'function') return;
    var qr = window.qrcode(0, 'M'); qr.addData(texto); qr.make();
    var n = qr.getModuleCount(), margen = 2, total = n + margen * 2;
    var lado = canvas.width, celda = lado / total;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, lado, lado);
    ctx.fillStyle = '#1D1340';
    for (var f = 0; f < n; f++) for (var c = 0; c < n; c++) {
      if (qr.isDark(f, c)) ctx.fillRect(Math.floor((c + margen) * celda), Math.floor((f + margen) * celda), Math.ceil(celda), Math.ceil(celda));
    }
  }

  /* ---------- pintar el pasaporte ---------- */
  function pintar() {
    var d = datos;
    $('pId').textContent = 'N.º ' + d.id; $('bId').textContent = 'N.º ' + d.id; $('qrId').textContent = d.id;
    $('pNombre').textContent = d.nombre; $('qrNombre').textContent = d.nombre;
    $('vNombre').textContent = d.nombre; $('rNombre').textContent = d.nombre;
    $('pIniciales').textContent = iniciales(d.nombre);
    $('pNivel').textContent = d.nivel.num ? 'Nivel ' + d.nivel.num + ' · ' + d.nivel.nombre : 'Viajero nuevo';
    $('pViajes').textContent = d.viajes; $('pSellos').textContent = d.coleccion; $('pTotal').textContent = '/' + d.total;
    $('pPaises').textContent = d.paises; $('pPaisesTxt').textContent = d.paises === 1 ? 'país' : 'países';
    pintarPremioCercano(); pintarSellos(); pintarViajes(); pintarPremios();
    dibujarQR($('qrMini'), d.id);
  }

  function pintarPremioCercano() {
    var caja = $('tarjetaPremio'); vaciar(caja);
    var p = datos.premios.filter(function (x) { return !x.listo; })[0] || datos.premios[datos.premios.length - 1];
    if (!p) { caja.classList.add('oculto'); return; }
    var icono = el('div', { clase: 'icono-premio' }, [svg('M3 10h18v11H3z|M12 10v11|M3 14h18|M12 10c-2.5 0-5-1.2-5-3a2 2 0 0 1 4 0c0 1.8 1 3 1 3z|M12 10c2.5 0 5-1.2 5-3a2 2 0 0 0-4 0c0 1.8-1 3-1 3z', '#5018D8', 22)]);
    var puntos = el('div', { clase: 'puntos' });
    for (var i = 0; i < p.sellos; i++) puntos.appendChild(el('i', { clase: i < datos.viajes ? 'lleno' : '' }));
    var faltan = p.sellos - datos.viajes;
    var texto = p.listo ? '¡Desbloqueado! Se aplica en tu próxima reserva.' : 'Te ' + (faltan === 1 ? 'falta 1 sello' : 'faltan ' + faltan + ' sellos') + ' para desbloquearlo.';
    caja.appendChild(icono);
    caja.appendChild(el('div', { clase: 'tarjeta-textos', estilo: { gap: '6px' } }, [
      el('div', { clase: 'premio-fila' }, [el('b', { texto: p.premio }), el('small', { texto: 'a los ' + p.sellos + ' sellos' })]),
      puntos,
      el('span', { clase: 'premio-estado' + (p.listo ? ' listo' : ''), texto: texto })
    ]));
  }

  function pintarSellos() {
    var grid = $('gridSellos'); vaciar(grid);
    var lista = datos.sellos.filter(function (s) { return s.tipo === tipoSellos; })
      .sort(function (a, b) { return (b.ganado ? 1 : 0) - (a.ganado ? 1 : 0); });
    var vistos = leer('sellosVistos').split(',');
    var ec = datos.sellos.filter(function (s) { return s.tipo === 'Nacional'; });
    var mu = datos.sellos.filter(function (s) { return s.tipo !== 'Nacional'; });
    var cuenta = function (l) { return l.filter(function (s) { return s.ganado; }).length + '/' + l.length; };
    $('segEc').textContent = 'Ecuador · ' + cuenta(ec); $('segMu').textContent = 'El mundo · ' + cuenta(mu);
    lista.forEach(function (s) {
      var celda;
      if (s.ganado) {
        var img = el('img', { attrs: { src: s.img, alt: 'Sello ' + s.nombre, loading: 'lazy' }, estilo: { '--r': giro(s.clave) + 'deg', transform: 'rotate(' + giro(s.clave) + 'deg)' } });
        if (vistos.indexOf(s.clave) < 0) img.className = 'sello-nuevo';
        celda = el('div', { clase: 'celda' }, [img, el('span', { clase: 'fecha', texto: fechaBonita(s.fecha) + (s.veces > 1 ? ' · x' + s.veces : '') })]);
      } else {
        celda = el('div', { clase: 'celda' }, [el('div', { clase: 'falta', texto: '?' }), el('span', { clase: 'nombre', texto: s.nombre })]);
      }
      grid.appendChild(celda);
    });
    guardar('sellosVistos', datos.sellos.filter(function (s) { return s.ganado; }).map(function (s) { return s.clave; }).join(','));
  }

  function tarjetaViaje(v) {
    var link = v.pdf || ('https://wa.me/' + WHATSAPP_EXPLOREIT + '?text=' + encodeURIComponent('Hola, quiero información del viaje ' + v.viaje + ' (' + fechaBonita(v.fecha) + ') 🙌'));
    var foto = el('img', { clase: 'viaje-foto' + (v.foto ? '' : ' sello'), attrs: { src: v.foto || v.sello, alt: v.viaje, loading: 'lazy' } });
    foto.addEventListener('error', function () { if (foto.src !== v.sello && v.sello) { foto.src = v.sello; foto.classList.add('sello'); } });
    var chips = el('div', { clase: 'viaje-chips' }, [
      v.reservado ? el('span', { clase: 'chip lleno', texto: 'Reservado' }) : el('span', { clase: 'chip', texto: v.internacional ? 'Internacional' : 'Ecuador' }),
      v.masFechas ? el('span', { clase: 'chip', texto: '+' + v.masFechas + (v.masFechas === 1 ? ' fecha' : ' fechas') }) : null,
      v.sello ? el('img', { clase: 'viaje-sello', attrs: { src: v.sello, alt: 'Sello que ganas', loading: 'lazy' } }) : null
    ]);
    return el('a', { clase: 'tarjeta viaje' + (v.reservado ? ' reservado' : ''), attrs: { href: link, target: '_blank', rel: 'noopener' } }, [
      foto,
      el('div', { clase: 'tarjeta-textos' }, [el('b', { texto: v.viaje }), el('span', { texto: fechaBonita(v.fecha) }), chips]),
      svg('M9 5l7 7-7 7', v.reservado ? '#5018D8' : '#9C8F75', 22)
    ]);
  }

  function pintarViajes() {
    var res = $('vReservadas'), prox = $('vProximas'); vaciar(res); vaciar(prox);
    var reservadas = datos.proximas.filter(function (v) { return v.reservado; });
    var otras = datos.proximas.filter(function (v) { return !v.reservado; });
    if (reservadas.length) {
      res.appendChild(el('h2', { clase: 'titulo-seccion', texto: reservadas.length === 1 ? 'Tu próxima salida' : 'Tus próximas salidas' }));
      reservadas.forEach(function (v) { res.appendChild(el('div', { estilo: { 'margin-top': '10px' } }, [tarjetaViaje(v)])); });
    }
    prox.appendChild(el('h2', { clase: 'titulo-seccion', texto: 'Próximas salidas', estilo: { 'margin-top': reservadas.length ? '14px' : '6px' } }));
    if (!otras.length) prox.appendChild(el('p', { clase: 'vacio', texto: 'Pronto anunciamos nuevas salidas.' }));
    otras.forEach(function (v) { prox.appendChild(el('div', { estilo: { 'margin-top': '10px' } }, [tarjetaViaje(v)])); });
  }

  function pintarPremios() {
    var d = datos;
    $('rTitulo').textContent = d.nivel.num ? 'Eres ' + d.nivel.nombre : '¡Bienvenido a tu pasaporte!';
    $('rFalta').textContent = d.siguienteNivel
      ? 'Te ' + (d.siguienteNivel.faltan === 1 ? 'falta 1 sello' : 'faltan ' + d.siguienteNivel.faltan + ' sellos') + ' para llegar a ' + d.siguienteNivel.nombre + '.'
      : 'Llegaste al nivel más alto. ¡Eres leyenda!';
    var ruta = $('rRuta'); vaciar(ruta);
    d.niveles.forEach(function (n) {
      var clase = n.num < d.nivel.num ? ' paso' : (n.num === d.nivel.num ? ' actual' : '');
      var punto = el('div', { clase: 'ruta-punto', texto: n.num < d.nivel.num ? '' : String(n.num) });
      if (n.num < d.nivel.num) punto.appendChild(svg('M5 12.5l4.5 4.5L19 7.5', '#5018D8', 14));
      ruta.appendChild(el('div', { clase: 'ruta-paso' + clase }, [punto, el('b', { texto: n.nombre }), el('small', { texto: n.rango })]));
    });
    var lista = $('rPremios'); vaciar(lista);
    d.premios.forEach(function (p) {
      var faltan = p.sellos - d.viajes;
      var punto = el('div', { clase: 'premio-punto' }, [p.listo ? svg('M5 12.5l4.5 4.5L19 7.5', '#FFFFFF', 15) : svg('M7 11V8a5 5 0 0 1 10 0v3|M5 11h14v10H5z', '#9C8F75', 14)]);
      lista.appendChild(el('div', { clase: 'premio' + (p.listo ? ' listo' : '') }, [punto, el('div', { clase: 'premio-textos' }, [
        el('small', { texto: p.sellos + ' SELLOS' }), el('b', { texto: p.premio }),
        el('span', { texto: p.listo ? 'Desbloqueado' : 'Te ' + (faltan === 1 ? 'falta 1 sello' : 'faltan ' + faltan + ' sellos') })
      ])]));
    });
  }

  /* ---------- navegación ---------- */
  Array.prototype.forEach.call(document.querySelectorAll('.barra button'), function (b) {
    b.addEventListener('click', function () {
      Array.prototype.forEach.call(document.querySelectorAll('.barra button'), function (x) { x.classList.toggle('activo', x === b); });
      ['tabPasaporte', 'tabViajes', 'tabPremios'].forEach(function (t) { mostrar(t, t === b.getAttribute('data-tab')); });
      window.scrollTo(0, 0);
    });
  });
  $('segEc').addEventListener('click', function () { tipoSellos = 'Nacional'; $('segEc').classList.add('activo'); $('segMu').classList.remove('activo'); pintarSellos(); });
  $('segMu').addEventListener('click', function () { tipoSellos = 'Internacional'; $('segMu').classList.add('activo'); $('segEc').classList.remove('activo'); pintarSellos(); });
  $('botonQR').addEventListener('click', function () { mostrar('hojaQR', true); dibujarQR($('qrGrande'), datos.id); });
  $('cerrarQR').addEventListener('click', function () { mostrar('hojaQR', false); });
  $('hojaQR').addEventListener('click', function (e) { if (e.target === $('hojaQR')) mostrar('hojaQR', false); });

  /* ---------- primera vez ---------- */
  function mostrarFormulario() {
    var palabras = String(datos.nombre || '').trim().split(/\s+/).filter(Boolean);
    var corte = palabras.length >= 4 ? 2 : 1;
    $('fNombres').value = palabras.slice(0, corte).join(' ');
    $('fApellidos').value = palabras.slice(corte).join(' ');
    $('bHola').textContent = '¡Hola, ' + (palabras[0] || 'viajero') + '!';
    mostrar('campoNacimiento', datos.faltan.nacimiento);
    mostrar('campoTelefono', datos.faltan.telefono);
    mostrar('campoCorreo', datos.faltan.correo);
    mostrar('bienvenida', true); mostrar('app', false);
  }
  $('fGuardar').addEventListener('click', function () {
    var err = $('fError'); err.classList.add('oculto');
    var f = {
      nombres: $('fNombres').value.trim(), apellidos: $('fApellidos').value.trim(),
      nacimiento: datos.faltan.nacimiento ? $('fNacimiento').value : '',
      telefono: datos.faltan.telefono ? $('fTelefono').value.trim() : '',
      correo: datos.faltan.correo ? $('fCorreo').value.trim() : ''
    };
    var problema = '';
    if (!f.nombres || !f.apellidos) problema = 'Escribe tus nombres y apellidos.';
    else if (datos.faltan.nacimiento && !f.nacimiento) problema = 'Falta tu fecha de nacimiento.';
    else if (datos.faltan.telefono && f.telefono.replace(/\D/g, '').length < 9) problema = 'Falta tu número de WhatsApp.';
    else if (datos.faltan.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo)) problema = 'Revisa tu correo electrónico.';
    else if (!$('fAcepta').checked) problema = 'Acepta el uso de tus datos para continuar.';
    if (problema) { err.textContent = problema; err.classList.remove('oculto'); return; }
    var b = $('fGuardar'); b.disabled = true; b.textContent = 'Guardando…';
    llamar('completarPerfil', token, f.nombres, f.apellidos, f.nacimiento, f.telefono, f.correo, true, $('fNovedades').checked)
      .then(function () { return cargar(true); })
      .catch(function (e) { err.textContent = e.message; err.classList.remove('oculto'); })
      .finally(function () { b.disabled = false; b.textContent = 'Guardar y abrir mi pasaporte'; });
  });

  /* ---------- inicio ---------- */
  function abrir() {
    mostrar('portada', false);
    try { sessionStorage.setItem('pasaporteAbierto', '1'); } catch (e) {}
    if (!datos) return;
    if (datos.perfilCompleto) { mostrar('bienvenida', false); mostrar('app', true); } else mostrarFormulario();
  }
  $('portada').addEventListener('click', abrir);

  function cargar(directo) {
    return llamar('pasaporte', token).then(function (d) {
      datos = d; estado('');
      pintar();
      var yaAbierto = false;
      try { yaAbierto = sessionStorage.getItem('pasaporteAbierto') === '1'; } catch (e) {}
      if (directo || yaAbierto) abrir(); else mostrar('portada', true);
    }).catch(function (e) {
      estado(e.codigo === 'PASAPORTE' ? e.message : (e.message || 'No pudimos abrir tu pasaporte.'));
    });
  }

  if (!token) estado('Abre tu pasaporte con el link que te mandó Explore It por WhatsApp.');
  else cargar(false);
})();
