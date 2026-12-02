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
  function llamar(fn) { return llamarCon(fn, Array.prototype.slice.call(arguments, 1), 30000); }
  function llamarCon(fn, args, ms) {
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    var reloj = ctrl ? setTimeout(function () { ctrl.abort(); }, ms) : null;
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
    pintarAvatar();
    $('pNivel').textContent = d.nivel.num ? 'Nivel ' + d.nivel.num + ' · ' + d.nivel.nombre : 'Viajero nuevo';
    // Socios del Infinity: el pasaporte toma el degradado de la campaña y dice «Infinity».
    document.body.classList.toggle('infinity', !!d.infinity);
    $('pEtiqueta').textContent = d.infinity ? 'PASAPORTE INFINITY' : 'PASAPORTE';
    $('pDesde').textContent = d.viajandoDesde ? 'Viajando con Explore It desde ' + d.viajandoDesde : '';
    mostrar('pDesde', !!d.viajandoDesde);
    $('pViajes').textContent = d.viajes; $('pSellos').textContent = d.coleccion; $('pTotal').textContent = '/' + d.total;
    $('pPaises').textContent = d.paises; $('pPaisesTxt').textContent = d.paises === 1 ? 'país' : 'países';
    pintarPremioCercano(); pintarSellos(); pintarViajes(); pintarPremios(); pintarWallet(); pintarTarjetaQR();
    dibujarQR($('qrMini'), d.id);
  }

  /* ---------- pase de Wallet (se crea solo cuando el viajero lo pide) ---------- */
  var SISTEMA = (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
    ? 'apple' : (/Android/i.test(navigator.userAgent) ? 'google' : '');
  function textoWallet() {
    if (datos && datos.wallet) return 'Ver mi pase de Wallet';
    return SISTEMA === 'apple' ? 'Agregar a Apple Wallet' : (SISTEMA === 'google' ? 'Agregar a Google Wallet' : 'Agregar a mi Wallet');
  }
  function pintarWallet() { $('walletTexto').textContent = textoWallet(); mostrar('botonWallet', true); }
  $('botonWallet').addEventListener('click', function () {
    var b = $('botonWallet'), err = $('walletError');
    if (b.disabled) return;
    err.classList.add('oculto');
    b.disabled = true; $('walletTexto').textContent = 'Preparando tu pase…';
    llamar('wallet', token).then(function (r) {
      datos.wallet = true;
      var destino = (SISTEMA === 'apple' && r.apple) || (SISTEMA === 'google' && r.google) || r.link;
      if (!/^https:\/\/(api|app)\.epasscard\.com\//.test(String(destino || ''))) throw nuevoError('No se pudo abrir tu pase. Intenta otra vez.');
      window.location.href = destino;
    }).catch(function (e) {
      err.textContent = e.message; err.classList.remove('oculto');
    }).finally(function () {
      b.disabled = false; $('walletTexto').textContent = textoWallet();
    });
  });

  function pintarPremioCercano() {
    var caja = $('tarjetaPremio'); vaciar(caja);
    var p = datos.premios.filter(function (x) { return !x.listo; })[0] || datos.premios[datos.premios.length - 1];
    if (!p || datos.premiosAplican === false) { caja.classList.add('oculto'); return; }
    caja.classList.remove('oculto');
    var icono = el('div', { clase: 'icono-premio' }, [svg('M3 10h18v11H3z|M12 10v11|M3 14h18|M12 10c-2.5 0-5-1.2-5-3a2 2 0 0 1 4 0c0 1.8 1 3 1 3z|M12 10c2.5 0 5-1.2 5-3a2 2 0 0 0-4 0c0 1.8-1 3-1 3z', '#5018D8', 22)]);
    var puntos = el('div', { clase: 'puntos' });
    var cuentan = datos.viajesPremios != null ? datos.viajesPremios : datos.viajes;
    for (var i = 0; i < p.sellos; i++) puntos.appendChild(el('i', { clase: i < cuentan ? 'lleno' : '' }));
    var faltan = p.sellos - cuentan;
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
        celda = el('button', { clase: 'celda', attrs: { type: 'button', 'aria-label': 'Ver los recuerdos de ' + s.nombre } },
          [img, el('span', { clase: 'fecha', texto: s.fisico ? 'Pasaporte físico' : fechaBonita(s.fecha) + (s.veces > 1 ? ' · x' + s.veces : '') })]);
        celda.addEventListener('click', function () { abrirRecuerdo(s); });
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
    var actual = d.nivel.beneficio ? 'Tu beneficio: ' + d.nivel.beneficio + '. ' : '';
    var sig = d.siguienteNivel
      ? 'Te ' + (d.siguienteNivel.faltan === 1 ? 'falta 1 sello' : 'faltan ' + d.siguienteNivel.faltan + ' sellos') + ' para llegar a ' + d.siguienteNivel.nombre +
        (d.siguienteNivel.beneficio ? ' (' + d.siguienteNivel.beneficio + ')' : '') + '.'
      : 'Llegaste al nivel más alto. ¡Eres leyenda!';
    $('rFalta').textContent = d.premiosAplican === false ? 'Socio Infinity: tus viajes nacionales son ilimitados.' : actual + sig;
    var aplica = d.premiosAplican !== false;
    mostrar('rPremiosTitulo', aplica); mostrar('rPremios', aplica); mostrar('rInfinity', !aplica);
    var ruta = $('rRuta'); vaciar(ruta);
    d.niveles.forEach(function (n) {
      var clase = n.num < d.nivel.num ? ' paso' : (n.num === d.nivel.num ? ' actual' : '');
      var punto = el('div', { clase: 'ruta-punto', texto: n.num < d.nivel.num ? '' : String(n.num) });
      if (n.num < d.nivel.num) punto.appendChild(svg('M5 12.5l4.5 4.5L19 7.5', '#5018D8', 14));
      ruta.appendChild(el('div', { clase: 'ruta-paso' + clase }, [punto, el('b', { texto: n.nombre }), el('small', { texto: n.rango }),
        n.beneficio ? el('small', { clase: 'ruta-beneficio', texto: n.beneficio + ' siempre' }) : null]));
    });
    var amigos = d.amigos || 0;
    $('rAmigos').textContent = amigos;
    $('rAmigosTitulo').textContent = amigos === 1 ? 'Explorador que trajiste' : 'Exploradores que trajiste';
    var cr = d.referidos && d.referidos.credito;
    $('rAmigosTexto').textContent = cr
      ? (cr.disponible ? 'Tienes $' + cr.disponible + ' de crédito. Ganas $' + cr.porReferido + ' por cada explorador que traigas.'
                       : 'Ganas $' + cr.porReferido + ' de crédito por cada explorador que traigas. Toca para ver cómo.')
      : (amigos ? '¡Gracias por compartir Explore It! Toca para ver tus referidos.' : 'Invita a tus amigos a viajar. Toca para ver cómo.');
    var lista = $('rPremios'); vaciar(lista);
    d.premios.forEach(function (p) {
      var faltan = p.sellos - (d.viajesPremios != null ? d.viajesPremios : d.viajes);
      var punto = el('div', { clase: 'premio-punto' }, [p.listo ? svg('M5 12.5l4.5 4.5L19 7.5', '#FFFFFF', 15) : svg('M7 11V8a5 5 0 0 1 10 0v3|M5 11h14v10H5z', '#9C8F75', 14)]);
      lista.appendChild(el('div', { clase: 'premio' + (p.listo ? ' listo' : '') }, [punto, el('div', { clase: 'premio-textos' }, [
        el('small', { texto: p.sellos + (p.sellos === 1 ? ' SELLO' : ' SELLOS') }), el('b', { texto: p.premio }),
        el('span', { texto: p.listo ? 'Desbloqueado' : 'Te ' + (faltan === 1 ? 'falta 1 sello' : 'faltan ' + faltan + ' sellos') })
      ])]));
    });
  }

  /* ---------- referidos: los exploradores que trajo (pedido de Jordan, 2 dic) ---------- */
  function abrirReferidos() {
    var d = datos, r = d.referidos || { total: d.amigos || 0, viajes: [], beneficios: [] };
    $('refTotal').textContent = r.total;
    $('refTitulo').textContent = r.total === 1 ? 'explorador que trajiste' : 'exploradores que trajiste';
    $('refCodigo').textContent = d.id;
    var nombre = String(d.nombre || '').split(/\s+/)[0] || '';
    var texto = '¡Vente a viajar conmigo con Explore It! Escríbeles al WhatsApp +593 96 080 0480 y diles que vas de parte de ' +
      nombre + ' (código ' + d.id + '). https://wa.me/593960800480';
    $('refInvitar').href = 'https://wa.me/?text=' + encodeURIComponent(texto);
    var lista = $('refBeneficios'); vaciar(lista);
    (r.beneficios || []).forEach(function (b) {
      var faltan = b.exploradores - r.total;
      var punto = el('div', { clase: 'premio-punto' }, [b.listo ? svg('M5 12.5l4.5 4.5L19 7.5', '#FFFFFF', 15) : svg('M7 11V8a5 5 0 0 1 10 0v3|M5 11h14v10H5z', '#9C8F75', 14)]);
      lista.appendChild(el('div', { clase: 'premio' + (b.listo ? ' listo' : '') }, [punto, el('div', { clase: 'premio-textos' }, [
        el('small', { texto: b.exploradores + (b.exploradores === 1 ? ' EXPLORADOR' : ' EXPLORADORES') }), el('b', { texto: b.beneficio }),
        el('span', { texto: b.listo ? 'Desbloqueado' : 'Te ' + (faltan === 1 ? 'falta 1 explorador' : 'faltan ' + faltan + ' exploradores') })
      ])]));
    });
    var cr = r.credito;
    if (cr) {
      $('refCreditoMonto').textContent = '$' + cr.disponible;
      $('refCreditoTexto').textContent = 'Ganas $' + cr.porReferido + ' por cada explorador que traigas' +
        (cr.usado ? ' (ya usaste $' + cr.usado + ' de $' + cr.ganado + ').' : '. Se descuenta de tu próxima reserva.');
    }
    mostrar('refCredito', !!cr);
    mostrar('refBeneficios', !!(r.beneficios || []).length);
    mostrar('refPronto', !cr && !(r.beneficios || []).length && !d.infinity);
    mostrar('refInfinity', !!d.infinity);
    var viajes = $('refViajes'); vaciar(viajes);
    if (!(r.viajes || []).length) viajes.appendChild(el('p', { clase: 'regla', texto: 'Todavía no hay viajes con exploradores. ¡El primero puede ser el próximo!' }));
    (r.viajes || []).forEach(function (v) {
      viajes.appendChild(el('div', { clase: 'ref-viaje' }, [
        el('span', { clase: 'ref-viaje-textos' }, [el('b', { texto: v.viaje }), el('span', { texto: fechaBonita(v.fecha) })]),
        el('span', { clase: 'chip lleno', texto: '+' + v.n })
      ]));
    });
    mostrar('hojaReferidos', true); document.body.classList.add('quieto');
    $('hojaReferidos').querySelector('.hoja-referidos').scrollTop = 0;
  }
  function cerrarReferidos() { mostrar('hojaReferidos', false); document.body.classList.remove('quieto'); }
  $('botonReferidos').addEventListener('click', abrirReferidos);
  $('refCerrar').addEventListener('click', cerrarReferidos);
  $('hojaReferidos').addEventListener('click', function (e) { if (e.target === $('hojaReferidos')) cerrarReferidos(); });

  /* ---------- fotos y videos en el Drive de Explore It ---------- */
  var IMG_DRIVE = 'https://lh3.googleusercontent.com/d/';
  function urlImagen(id, ancho) { return IMG_DRIVE + encodeURIComponent(id) + '=w' + ancho; }
  function urlVideo(id) { return 'https://drive.google.com/file/d/' + encodeURIComponent(id) + '/preview'; }
  var MAX_VIDEO = 1024 * 1024 * 1024;

  var relojAviso = null;
  function aviso(texto, ms) {
    var a = $('aviso'); a.textContent = texto; mostrar('aviso', true);
    clearTimeout(relojAviso); relojAviso = setTimeout(function () { mostrar('aviso', false); }, ms || 3500);
  }

  function cargarImagen(archivo) {
    return new Promise(function (ok, mal) {
      var url = URL.createObjectURL(archivo), im = new Image();
      im.onload = function () { im.__url = url; ok(im); };
      im.onerror = function () { URL.revokeObjectURL(url); mal(nuevoError('No pude abrir esa foto. Prueba con otra.')); };
      im.src = url;
    });
  }
  function soltarImagen(im) { if (im && im.__url) { URL.revokeObjectURL(im.__url); im.__url = ''; } }

  /** Fotos a 2.048 px (JPEG 0,86): se ven igual en el celular y suben mucho más rápido. */
  function prepararFoto(archivo) {
    if (!/^image\/(jpeg|jpg|png|webp|heic|heif)$/i.test(archivo.type)) return Promise.resolve(archivo);
    return cargarImagen(archivo).then(function (im) {
      var w = im.naturalWidth, h = im.naturalHeight, k = Math.min(1, 2048 / Math.max(w, h));
      if (k === 1 && /jpe?g/i.test(archivo.type) && archivo.size <= 2500000) { soltarImagen(im); return archivo; }
      var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      return new Promise(function (ok) {
        c.toBlob(function (b) { soltarImagen(im); ok(b && b.size ? b : archivo); }, 'image/jpeg', 0.86);
      });
    }).catch(function () { return archivo; });
  }

  /* Subida: directo del celular a Google Drive con el link de un solo uso; si el navegador no deja, por trozos. */
  var modoTrozos = leer('modoSubida') === 'trozos';
  function putDirecto(url, blob, mime, progreso) {
    return new Promise(function (ok, mal) {
      var x = new XMLHttpRequest();
      x.open('PUT', url);
      x.setRequestHeader('Content-Type', mime);
      x.upload.onprogress = function (e) { if (e.lengthComputable) progreso(e.loaded / e.total); };
      x.onload = function () {
        if (x.status === 200 || x.status === 201) {
          var id = ''; try { id = JSON.parse(x.responseText).id || ''; } catch (e) { id = ''; }
          ok(id);
        } else { var e = new Error('http ' + x.status); e.red = false; mal(e); }
      };
      x.onerror = x.onabort = x.ontimeout = function () { var e = new Error('red'); e.red = true; mal(e); };
      x.send(blob);
    });
  }
  function enBase64(blob) {
    return new Promise(function (ok, mal) {
      var fr = new FileReader();
      fr.onload = function () { var s = String(fr.result); ok(s.slice(s.indexOf(',') + 1)); };
      fr.onerror = function () { mal(nuevoError('No pude leer el archivo.')); };
      fr.readAsDataURL(blob);
    });
  }
  function porTrozos(s, blob, progreso) {
    var total = blob.size, pos = 0;
    function paso() {
      var fin = Math.min(pos + s.trozo, total);
      return enBase64(blob.slice(pos, fin))
        .then(function (b64) { return llamarCon('subirTrozo', [token, s.subida, pos, b64], 120000); })
        .then(function (r) {
          pos = fin; progreso(pos / total);
          if (r.listo) return r.item;
          if (pos >= total) throw nuevoError('La subida no terminó. Intenta otra vez.');
          return paso();
        });
    }
    return paso();
  }
  function subirArchivo(blob, tipo, clave, nombre, progreso) {
    var mime = String(blob.type || '').toLowerCase() || (tipo === 'video' ? 'video/mp4' : 'image/jpeg');
    progreso = progreso || function () {};
    function inicio() { return llamar('subirInicio', token, clave || '', tipo, mime, blob.size, String(nombre || 'archivo').slice(0, 80)); }
    function trozos(guardarModo) {
      progreso(0);
      return inicio().then(function (s) { return porTrozos(s, blob, progreso); })
        .then(function (item) { if (guardarModo) { modoTrozos = true; guardar('modoSubida', 'trozos'); } return item; });
    }
    if (modoTrozos) return trozos(false);
    return inicio().then(function (s) {
      var falloDeRed = false;
      return putDirecto(s.url, blob, mime, progreso)
        .then(function (id) { return llamar('subirFin', token, s.subida, id || ''); })
        .catch(function (e) {
          falloDeRed = !!(e && e.red);
          // Quizás sí subió y el navegador no dejó leer la respuesta: se busca por nombre.
          return llamar('subirFin', token, s.subida, '').catch(function () { return trozos(falloDeRed); });
        });
    });
  }

  /* ---------- foto de perfil (el «+» como en Instagram) ---------- */
  var fotoLocal = '';
  function pintarAvatar() {
    var f = $('pFoto'), src = fotoLocal || (datos && datos.foto ? urlImagen(datos.foto, 400) : '');
    if (src) { if (f.getAttribute('src') !== src) f.src = src; mostrar('pFoto', true); mostrar('pIniciales', false); }
    else { mostrar('pFoto', false); mostrar('pIniciales', true); }
  }
  $('pFoto').addEventListener('error', function () { mostrar('pFoto', false); mostrar('pIniciales', true); });
  $('pAvatar').addEventListener('click', function () { $('archivoPerfil').click(); });

  var rec0 = { img: null, zoom: 1, x: 0, y: 0, arrastre: null };
  function dibujarRecorte() {
    var c = $('recorte'), ctx = c.getContext('2d'), L = c.width, im = rec0.img;
    if (!im) return;
    var k = Math.max(L / im.naturalWidth, L / im.naturalHeight) * rec0.zoom;
    var w = im.naturalWidth * k, h = im.naturalHeight * k, mx = (w - L) / 2, my = (h - L) / 2;
    rec0.x = Math.max(-mx, Math.min(mx, rec0.x)); rec0.y = Math.max(-my, Math.min(my, rec0.y));
    ctx.fillStyle = '#FFFFFF'; ctx.fillRect(0, 0, L, L);
    ctx.drawImage(im, (L - w) / 2 + rec0.x, (L - h) / 2 + rec0.y, w, h);
  }
  function cerrarRecorte() { mostrar('hojaFoto', false); soltarImagen(rec0.img); rec0.img = null; document.body.classList.remove('quieto'); }
  $('archivoPerfil').addEventListener('change', function () {
    var f = this.files && this.files[0]; this.value = '';
    if (!f) return;
    if (!/^image\//.test(f.type)) { aviso('Elige una foto.'); return; }
    cargarImagen(f).then(function (im) {
      soltarImagen(rec0.img);
      rec0.img = im; rec0.zoom = 1; rec0.x = 0; rec0.y = 0; $('zoom').value = 1;
      mostrar('fotoError', false); mostrar('hojaFoto', true); document.body.classList.add('quieto');
      dibujarRecorte();
    }).catch(function (e) { aviso(e.message); });
  });
  $('zoom').addEventListener('input', function () { rec0.zoom = parseFloat(this.value) || 1; dibujarRecorte(); });
  $('recorte').addEventListener('pointerdown', function (e) {
    rec0.arrastre = { x: e.clientX, y: e.clientY }; try { this.setPointerCapture(e.pointerId); } catch (err) {}
  });
  $('recorte').addEventListener('pointermove', function (e) {
    if (!rec0.arrastre) return;
    var k = this.width / this.getBoundingClientRect().width;
    rec0.x += (e.clientX - rec0.arrastre.x) * k; rec0.y += (e.clientY - rec0.arrastre.y) * k;
    rec0.arrastre = { x: e.clientX, y: e.clientY }; dibujarRecorte();
  });
  ['pointerup', 'pointercancel'].forEach(function (t) { $('recorte').addEventListener(t, function () { rec0.arrastre = null; }); });
  $('fotoOtra').addEventListener('click', function () { $('archivoPerfil').click(); });
  $('hojaFoto').addEventListener('click', function (e) { if (e.target === $('hojaFoto') && !$('fotoUsar').disabled) cerrarRecorte(); });
  $('fotoUsar').addEventListener('click', function () {
    var b = $('fotoUsar'); b.disabled = true; b.textContent = 'Subiendo…'; mostrar('fotoError', false);
    $('recorte').toBlob(function (blob) {
      if (!blob) { b.disabled = false; b.textContent = 'Usar esta foto'; return; }
      subirArchivo(blob, 'perfil', '', 'perfil.jpg', function (p) { b.textContent = 'Subiendo… ' + Math.round(p * 100) + ' %'; })
        .then(function (r) {
          datos.foto = r.foto;
          if (fotoLocal) URL.revokeObjectURL(fotoLocal);
          fotoLocal = URL.createObjectURL(blob);
          pintarAvatar(); cerrarRecorte(); aviso('¡Listo! Ya tienes foto en tu pasaporte.');
        })
        .catch(function (e) { $('fotoError').textContent = e.message || 'No se pudo subir. Intenta otra vez.'; mostrar('fotoError', true); })
        .finally(function () { b.disabled = false; b.textContent = 'Usar esta foto'; });
    }, 'image/jpeg', 0.88);
  });

  /* ---------- recuerdos de cada sello ---------- */
  var rec = null;            // { sello, datos, tab }
  var memoria = {};          // recuerdos ya cargados, por sello
  var cola = [];             // archivos subiendo (siguen aunque se cierre la hoja)
  var subiendo = false;
  var peli = { reloj: null, i: 0 };
  var MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  function abrirRecuerdo(s) {
    rec = { sello: s, datos: memoria[s.clave] || null, tab: 'album' };
    var img = $('recSello'); img.src = s.img; img.alt = 'Sello ' + s.nombre; img.style.transform = 'rotate(' + giro(s.clave) + 'deg)';
    $('recN').textContent = 'SELLO'; $('recNombre').textContent = s.nombre; $('recFecha').textContent = s.fisico ? 'Del pasaporte físico' : fechaBonita(s.fecha);
    $('recCargando').textContent = 'Abriendo tus recuerdos…';
    mostrar('hojaRecuerdo', true); document.body.classList.add('quieto');
    $('hojaRecuerdo').querySelector('.rec-contenido').scrollTop = 0;
    if (rec.datos) { rec.tab = rec.datos.album.length ? 'album' : 'mias'; pintarRecuerdo(); }
    else { pararPelicula(); mostrar('recPelicula', false); vaciar($('recGrid')); $('recNota').textContent = ''; mostrar('recCargando', true); }
    llamar('recuerdos', token, s.clave).then(function (r) {
      memoria[s.clave] = r;
      if (!rec || rec.sello !== s) return;
      var primeraVez = !rec.datos;
      rec.datos = r;
      if (primeraVez) rec.tab = r.album.length ? 'album' : 'mias';
      pintarRecuerdo();
    }).catch(function (e) {
      if (rec && rec.sello === s && !rec.datos) $('recCargando').textContent = e.message;
    });
  }
  function cerrarRecuerdo() {
    pararPelicula(); mostrar('hojaRecuerdo', false); rec = null; document.body.classList.remove('quieto');
  }
  $('recCerrar').addEventListener('click', cerrarRecuerdo);
  $('hojaRecuerdo').addEventListener('click', function (e) { if (e.target === $('hojaRecuerdo')) cerrarRecuerdo(); });

  /**
   * Deslizar hacia abajo para cerrar (como las hojas del iPhone): desde la rayita o la cabecera siempre;
   * desde el contenido, solo si ya está arriba del todo. Si se suelta antes de la mitad del camino, vuelve.
   */
  function deslizarParaCerrar(velo, hoja, zonas, contenido, cerrar) {
    var y0 = null, dy = 0, t0 = 0, activo = false;
    function y(e) { return e.touches && e.touches.length ? e.touches[0].clientY : e.clientY; }
    function empezar(e) {
      if (e.touches && e.touches.length > 1) return;
      var enZona = zonas.some(function (z) { return z && z.contains(e.target); });
      if (!enZona && !(contenido && contenido.scrollTop <= 0)) return;
      y0 = y(e); dy = 0; t0 = Date.now(); activo = enZona;
    }
    function mover(e) {
      if (y0 === null) return;
      dy = y(e) - y0;
      if (!activo) {
        if (dy > 8 && (!contenido || contenido.scrollTop <= 0)) { activo = true; y0 += dy; dy = 0; }
        else if (dy < -4) { y0 = null; return; }
        else return;
      }
      if (dy < 0) dy = 0;
      hoja.style.animation = 'none'; hoja.style.transition = 'none';
      hoja.style.transform = 'translateY(' + dy + 'px)';
      velo.style.backgroundColor = 'rgba(20, 10, 50, ' + (0.6 * Math.max(0, 1 - dy / (hoja.offsetHeight || 600))).toFixed(3) + ')';
      if (e.cancelable) e.preventDefault();
    }
    function soltar() {
      if (y0 === null) return;
      y0 = null;
      if (!activo) return;
      activo = false;
      var rapido = dy / Math.max(1, Date.now() - t0) > 0.5;
      hoja.style.transition = 'transform .24s cubic-bezier(.2, .8, .2, 1)';
      if (dy > Math.min(160, (hoja.offsetHeight || 600) * 0.3) || (rapido && dy > 40)) {
        hoja.style.transform = 'translateY(100%)';
        setTimeout(function () { cerrar(); hoja.style.cssText = ''; velo.style.backgroundColor = ''; }, 230);
      } else {
        hoja.style.transform = 'translateY(0)'; velo.style.backgroundColor = '';
        setTimeout(function () { hoja.style.transition = ''; }, 250);
      }
    }
    hoja.addEventListener('touchstart', empezar, { passive: true });
    hoja.addEventListener('touchmove', mover, { passive: false });
    hoja.addEventListener('touchend', soltar);
    hoja.addEventListener('touchcancel', soltar);
    // Con el mouse (computadora): solo desde la rayita o la cabecera
    zonas.forEach(function (z) {
      if (!z) return;
      z.addEventListener('mousedown', function (e) {
        empezar(e);
        var m = function (ev) { mover(ev); }, u = function () { soltar(); window.removeEventListener('mousemove', m); window.removeEventListener('mouseup', u); };
        window.addEventListener('mousemove', m); window.addEventListener('mouseup', u);
      });
    });
  }
  deslizarParaCerrar($('hojaRecuerdo'), $('hojaRecuerdo').querySelector('.hoja-recuerdo'),
    [$('hojaRecuerdo').querySelector('.agarre'), $('hojaRecuerdo').querySelector('.rec-cabeza')],
    $('hojaRecuerdo').querySelector('.rec-contenido'), cerrarRecuerdo);
  $('recTabAlbum').addEventListener('click', function () { if (rec && rec.datos) { rec.tab = 'album'; pintarRecuerdo(); } });
  $('recTabMias').addEventListener('click', function () { if (rec && rec.datos) { rec.tab = 'mias'; pintarRecuerdo(); } });

  function pendientesDe(clave) { return cola.filter(function (u) { return u.clave === clave && u.estado !== 'listo'; }); }

  function pintarRecuerdo() {
    var r = rec.datos;
    mostrar('recCargando', false);
    $('recN').textContent = r.n ? 'SELLO N.º ' + r.n : 'SELLO';
    var ultima = r.visitas[r.visitas.length - 1] || {};
    $('recFecha').textContent = (r.visitas.length ? fechaBonita(ultima.fecha) : 'Del pasaporte físico') + (ultima.guia ? ' · Guía: ' + ultima.guia : '') +
      (r.visitas.length > 1 ? ' · ' + r.visitas.length + ' visitas' : '');
    $('recTabAlbum').textContent = 'Del viaje · ' + r.album.length;
    $('recTabMias').textContent = 'Mías · ' + r.mias.length;
    $('recTabAlbum').classList.toggle('activo', rec.tab === 'album');
    $('recTabMias').classList.toggle('activo', rec.tab === 'mias');
    pintarPelicula(); pintarGrid();
  }

  function mosaico(item, lista, i, esMia) {
    var b = el('button', { clase: 'mosaico', attrs: { type: 'button', 'aria-label': item.tipo === 'video' ? 'Ver video' : 'Ver foto' } });
    var src = item.local || (item.tipo === 'video' ? urlImagen(item.id, 360) : urlImagen(item.id, 360));
    if (src) {
      var img = el('img', { attrs: { src: src, alt: '', loading: 'lazy' } });
      img.addEventListener('error', function () { b.classList.add('sin-mini'); img.remove(); });
      b.appendChild(img);
    } else b.classList.add('sin-mini');
    if (item.tipo === 'video') b.appendChild(el('span', { clase: 'icono-video' }, [svg('M8 5.5v13l11-6.5z', '#FFFFFF', 12)]));
    b.addEventListener('click', function () { abrirVisor(lista, i, esMia); });
    return b;
  }

  function mosaicoSubiendo(u) {
    var b = el('div', { clase: 'mosaico' + (u.local ? '' : ' sin-mini'), attrs: { 'data-subida': u.uid } });
    if (u.local) b.appendChild(el('img', { attrs: { src: u.local, alt: '' } }));
    else if (u.tipo === 'video') b.appendChild(el('span', { clase: 'icono-video' }, [svg('M8 5.5v13l11-6.5z', '#FFFFFF', 12)]));
    var capa = el('div', { clase: 'capa' });
    b.appendChild(capa);
    pintarAvance(b, u);
    if (u.estado === 'error') {
      b.setAttribute('role', 'button'); b.setAttribute('tabindex', '0');
      b.addEventListener('click', function () { u.estado = 'espera'; u.error = ''; u.avance = 0; pintarGrid(); procesarCola(); });
    }
    return b;
  }
  function pintarAvance(b, u) {
    var capa = b.querySelector('.capa'); vaciar(capa);
    if (u.estado === 'error') {
      capa.className = 'capa error';
      capa.appendChild(el('span', { texto: 'No se subió' }));
      capa.appendChild(el('small', { texto: (u.error || '') + ' Toca para reintentar.' }));
      return;
    }
    capa.className = 'capa';
    capa.appendChild(el('span', { texto: u.estado === 'espera' ? 'En cola' : (u.estado === 'preparando' ? 'Preparando…' : Math.round(u.avance * 100) + ' %') }));
    var barra = el('div', { clase: 'barra-avance' }, [el('i', { estilo: { width: Math.round(u.avance * 100) + '%' } })]);
    capa.appendChild(barra);
  }

  function pintarGrid() {
    var grid = $('recGrid'); vaciar(grid);
    var r = rec.datos, nota = $('recNota');
    nota.className = 'rec-nota';
    if (rec.tab === 'album') {
      r.album.forEach(function (it, i) { grid.appendChild(mosaico(it, r.album, i, false)); });
      nota.textContent = r.album.length
        ? 'Fotos y videos del equipo de Explore It, solo para los viajeros de esta salida.'
        : 'Cuando Explore It suba las fotos y videos de esta salida, van a aparecer aquí.';
      return;
    }
    var subir = el('button', { clase: 'subir', attrs: { type: 'button' } }, [svg('M12 5v14|M5 12h14', '#5018D8', 22), el('span', { texto: 'Subir' })]);
    subir.addEventListener('click', function () { $('archivoRecuerdos').click(); });
    grid.appendChild(subir);
    pendientesDe(rec.sello.clave).forEach(function (u) { grid.appendChild(mosaicoSubiendo(u)); });
    var mias = r.mias.slice().reverse();
    mias.forEach(function (it, i) { grid.appendChild(mosaico(it, mias, i, true)); });
    if (pendientesDe(rec.sello.clave).some(function (u) { return u.estado !== 'error'; })) {
      nota.className = 'rec-nota importante';
      nota.textContent = 'Subiendo… no cierres esta página hasta que termine.';
    } else {
      nota.textContent = 'Sube tus fotos y videos de este viaje. Se guardan en Explore It y solo se ven desde tu pasaporte.';
    }
  }

  $('archivoRecuerdos').addEventListener('change', function () {
    var archivos = Array.prototype.slice.call(this.files || []); this.value = '';
    if (!rec || !archivos.length) return;
    var clave = rec.sello.clave, grandes = 0;
    archivos.forEach(function (f) {
      var esVideo = /^video\//.test(f.type);
      if (!esVideo && !/^image\//.test(f.type)) return;
      if (esVideo && f.size > MAX_VIDEO) { grandes++; return; }
      cola.push({ uid: 'u' + Date.now() + '-' + Math.random().toString(36).slice(2), archivo: f, tipo: esVideo ? 'video' : 'foto',
                  clave: clave, avance: 0, estado: 'espera', local: esVideo ? '' : URL.createObjectURL(f) });
    });
    if (grandes) aviso(grandes === 1 ? 'Un video pesa más de 1 GB: recórtalo y vuelve a subirlo.' : grandes + ' videos pesan más de 1 GB: recórtalos y vuelve a subirlos.', 5000);
    rec.tab = 'mias'; pintarRecuerdo(); procesarCola();
  });

  function actualizarSubida(u) {
    if (!rec || rec.sello.clave !== u.clave || rec.tab !== 'mias') return;
    var b = $('recGrid').querySelector('[data-subida="' + u.uid + '"]');
    if (b) pintarAvance(b, u);
  }
  function procesarCola() {
    if (subiendo) return;
    var u = cola.filter(function (x) { return x.estado === 'espera'; })[0];
    if (!u) return;
    subiendo = true; u.estado = 'preparando'; actualizarSubida(u);
    var listo = u.tipo === 'foto' ? prepararFoto(u.archivo) : Promise.resolve(u.archivo);
    listo.then(function (blob) {
      u.estado = 'subiendo'; actualizarSubida(u);
      var nombre = String(u.archivo.name || (u.tipo === 'video' ? 'video.mp4' : 'foto.jpg'));
      if (blob !== u.archivo) nombre = nombre.replace(/\.[a-z0-9]{2,5}$/i, '') + '.jpg';
      return subirArchivo(blob, u.tipo, u.clave, nombre, function (p) { u.avance = p; actualizarSubida(u); });
    }).then(function (item) {
      u.estado = 'listo';
      item.local = u.local;
      var m = memoria[u.clave];
      if (m && !m.mias.some(function (x) { return x.id === item.id; })) m.mias.push(item);
      if (rec && rec.sello.clave === u.clave && rec.datos && rec.datos !== m && !rec.datos.mias.some(function (x) { return x.id === item.id; })) rec.datos.mias.push(item);
    }).catch(function (e) {
      u.estado = 'error'; u.error = (e && e.message) || 'Se cortó la subida.';
    }).finally(function () {
      subiendo = false;
      if (rec && rec.sello.clave === u.clave && rec.datos) pintarRecuerdo();
      var quedan = cola.filter(function (x) { return x.estado === 'espera'; }).length;
      if (!quedan && !cola.some(function (x) { return x.estado === 'error'; }) && cola.length) aviso('¡Listo! Tus recuerdos ya están en tu pasaporte.');
      if (!quedan) cola = cola.filter(function (x) { return x.estado !== 'listo'; });
      procesarCola();
    });
  }
  window.addEventListener('beforeunload', function (e) {
    if (cola.some(function (u) { return u.estado === 'espera' || u.estado === 'preparando' || u.estado === 'subiendo'; })) {
      e.preventDefault(); e.returnValue = '';
    }
  });

  /* «Recuerdo»: diapositivas con zoom suave y fundido, como los recuerdos del iPhone */
  function fotosDelRecuerdo() {
    var r = rec.datos;
    return r.album.concat(r.mias).filter(function (x) { return x.tipo === 'foto'; }).slice(0, 14);
  }
  function pintarPelicula() {
    pararPelicula();
    var fotos = fotosDelRecuerdo(), cont = $('recDiapos');
    vaciar(cont);
    if (!fotos.length) { mostrar('recPelicula', false); return; }
    mostrar('recPelicula', true);
    var portada = el('img', { clase: 'inicio', attrs: { src: fotos[0].local || urlImagen(fotos[0].id, 1080), alt: '' } });
    cont.appendChild(portada);
    var ultima = rec.datos.visitas[rec.datos.visitas.length - 1] || {}, p = partes(String(ultima.fecha || '').split(' al ')[0]);
    $('recPelTitulo').textContent = rec.datos.nombre;
    $('recPelMes').textContent = p ? MESES_LARGOS[p.m - 1] + ' ' + p.a : '';
    mostrar('recPlay', true); mostrar('recPausa', false);
  }
  function pararPelicula() {
    clearInterval(peli.reloj); peli.reloj = null;
  }
  $('recPlay').addEventListener('click', function () {
    var fotos = fotosDelRecuerdo(), cont = $('recDiapos');
    vaciar(cont);
    var imgs = fotos.map(function (f) { var im = el('img', { attrs: { src: f.local || urlImagen(f.id, 1080), alt: '' } }); cont.appendChild(im); return im; });
    peli.i = 0;
    var mostrarDiapo = function () {
      imgs.forEach(function (im, k) { im.classList.toggle('activa', k === peli.i); });
      if (imgs.length === 1) { imgs[0].classList.remove('activa'); void imgs[0].offsetWidth; imgs[0].classList.add('activa'); }
      peli.i = (peli.i + 1) % imgs.length;
    };
    requestAnimationFrame(mostrarDiapo);
    peli.reloj = setInterval(mostrarDiapo, 3400);
    mostrar('recPlay', false); mostrar('recPausa', true);
  });
  $('recPausa').addEventListener('click', function () { pintarPelicula(); });

  /* ---------- visor a pantalla completa ---------- */
  var visor = { lista: [], i: 0, mias: false, toque: null };
  function abrirVisor(lista, i, esMia) {
    visor.lista = lista; visor.i = i; visor.mias = esMia;
    mostrar('visor', true); pintarVisor();
  }
  function cerrarVisor() { vaciar($('visorMedio')); mostrar('visor', false); }
  function pintarVisor() {
    var it = visor.lista[visor.i], medio = $('visorMedio');
    vaciar(medio);
    if (!it) { cerrarVisor(); return; }
    if (it.tipo === 'video') {
      medio.appendChild(el('iframe', { attrs: { src: urlVideo(it.id), title: 'Video', allow: 'autoplay; fullscreen; picture-in-picture', allowfullscreen: '', referrerpolicy: 'no-referrer' } }));
    } else {
      var img = el('img', { attrs: { src: it.local || urlImagen(it.id, 2048), alt: 'Foto' } });
      img.addEventListener('error', function () { if (it.local && img.src !== urlImagen(it.id, 2048)) img.src = urlImagen(it.id, 2048); });
      medio.appendChild(img);
    }
    $('visorCuenta').textContent = (visor.i + 1) + ' de ' + visor.lista.length;
    $('visorBorrar').classList.toggle('oculto-suave', !visor.mias);
    mostrar('visorAnt', visor.i > 0); mostrar('visorSig', visor.i < visor.lista.length - 1);
  }
  function moverVisor(d) { var n = visor.i + d; if (n >= 0 && n < visor.lista.length) { visor.i = n; pintarVisor(); } }
  $('visorCerrar').addEventListener('click', cerrarVisor);
  $('visorAnt').addEventListener('click', function () { moverVisor(-1); });
  $('visorSig').addEventListener('click', function () { moverVisor(1); });
  $('visorMedio').addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; visor.toque = { x: t.clientX, y: t.clientY }; }, { passive: true });
  $('visorMedio').addEventListener('touchend', function (e) {
    if (!visor.toque) return;
    var t = e.changedTouches[0], dx = t.clientX - visor.toque.x, dy = t.clientY - visor.toque.y;
    visor.toque = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) moverVisor(dx < 0 ? 1 : -1);
    else if (dy > 90 && Math.abs(dy) > Math.abs(dx)) cerrarVisor();
  });
  document.addEventListener('keydown', function (e) {
    if ($('visor').classList.contains('oculto')) return;
    if (e.key === 'ArrowLeft') moverVisor(-1); else if (e.key === 'ArrowRight') moverVisor(1); else if (e.key === 'Escape') cerrarVisor();
  });
  $('visorBorrar').addEventListener('click', function () {
    var it = visor.lista[visor.i];
    if (!visor.mias || !it || !rec) return;
    if (!window.confirm(it.tipo === 'video' ? '¿Eliminar este video de tu pasaporte?' : '¿Eliminar esta foto de tu pasaporte?')) return;
    var b = $('visorBorrar'); b.disabled = true;
    llamar('borrarRecuerdo', token, it.id).then(function () {
      var quitar = function (l) { return l.filter(function (x) { return x.id !== it.id; }); };
      rec.datos.mias = quitar(rec.datos.mias);
      if (memoria[rec.sello.clave]) memoria[rec.sello.clave].mias = quitar(memoria[rec.sello.clave].mias);
      visor.lista = quitar(visor.lista);
      if (visor.i >= visor.lista.length) visor.i = visor.lista.length - 1;
      pintarRecuerdo();
      if (visor.lista.length) pintarVisor(); else cerrarVisor();
      aviso('Eliminado.');
    }).catch(function (e) { aviso(e.message); })
      .finally(function () { b.disabled = false; });
  });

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
  /* ---------- pase de abordar: el QR para el check-in, en horizontal ---------- */
  var CODIGOS = { 'camper-chimborazo': 'CHB', 'fullday-chimborazo': 'CHB', 'camper-reventador': 'REV', 'camper-el-altar': 'ALT',
    'tren-nariz-del-diablo': 'NDD', 'isla-de-la-plata': 'PLA', 'tres-islas': 'ISL', 'cueva-de-los-tayos': 'TAY', 'banos-de-aventura': 'BAN',
    'gualaquiza-extremo': 'GQZ', 'carnaval-2027': 'CNV', 'uyuni-atacama': 'UYU', 'iguazu': 'IGU', 'patagonia': 'PAT', 'guatemala': 'GUA',
    'sudamerica-backpackers': 'SAM', 'panama-san-blas': 'PTY', 'tailandia-turquia': 'BKK' };
  var AVION = 'M21 16v-2l-8-5V3.5c0-.83-.67-1.5-1.5-1.5S10 2.67 10 3.5V9l-8 5v2l8-2.5V19l-2 1.5V22l3.5-1 3.5 1v-1.5L13 19v-5.5l8 2.5z';
  var BUS = 'M4 16c0 .88.39 1.67 1 2.22V20c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h8v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1.78c.61-.55 1-1.34 1-2.22V6c0-3.5-3.58-4-8-4s-8 .5-8 4v10zm3.5 1c-.83 0-1.5-.67-1.5-1.5S6.67 14 7.5 14s1.5.67 1.5 1.5S8.33 17 7.5 17zm9 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm1.5-6H6V6h12v5z';
  function iconoLleno(d, color, tam, giro) {
    var ns = 'http://www.w3.org/2000/svg', s = document.createElementNS(ns, 'svg');
    s.setAttribute('width', tam); s.setAttribute('height', tam); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    if (giro) s.style.transform = 'rotate(' + giro + 'deg)';
    var p = document.createElementNS(ns, 'path'); p.setAttribute('d', d); p.setAttribute('fill', color); s.appendChild(p);
    return s;
  }
  function inicioDe(f) { var p = partes(String(f || '').split(' al ')[0]); return p ? new Date(+p.a, p.m - 1, p.d).getTime() : 0; }
  function claveDe(v) { var m = String(v.sello || '').match(/sellos\/([a-z0-9-]+)\.png/); return m ? m[1] : ''; }
  function codigoDe(v) {
    var c = CODIGOS[claveDe(v)];
    if (c) return c;
    var w = String(v.viaje || '').replace(/^(camper|full day|tour|semana santa:|carnaval:)\s*/i, '').replace(/^volc[aá]n\s*/i, '');
    return (w.normalize ? w.normalize('NFD').replace(/[̀-ͯ]/g, '') : w).replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'EXP';
  }
  /** Sus viajes reservados que todavía no pasan, del más cercano al más lejano. */
  function misViajes() {
    var l = (datos.proximas || []).filter(function (v) { return v.reservado; }).slice()
      .sort(function (a, b) { return inicioDe(a.fecha) - inicioDe(b.fecha); });
    var p = datos.proximo;
    if (p && !l.some(function (v) { return v.viaje === p.viaje && v.fecha === p.fecha; })) {
      l.unshift({ viaje: p.viaje, fecha: p.fecha, internacional: false, sello: '' });
    }
    return l;
  }
  var boleto = { i: 0 };
  function pintarTarjetaQR() {
    var v = misViajes()[0];
    mostrar('qrMini', !!v); mostrar('qrSinViaje', !v);
    $('qrSub').textContent = v ? v.viaje + ' · ' + fechaBonita(v.fecha) : 'Aún no tienes viajes reservados';
  }
  function pintarBoleto() {
    var l = misViajes(), v = l[boleto.i] || null;
    mostrar('boletoLleno', !!v); mostrar('talonQR', !!v); mostrar('boletoVacio', !v); mostrar('talonVacio', !v);
    if (!v) return;
    $('bolOrigenTxt').textContent = v.internacional ? 'Guayaquil' : 'Shell · WTC';
    $('bolCodigo').textContent = codigoDe(v);
    $('bolDestino').textContent = v.viaje;
    $('bolFecha').textContent = fechaBonita(v.fecha);
    var ic = $('bolIcono'); vaciar(ic); ic.appendChild(v.internacional ? iconoLleno(AVION, '#5018D8', 26, 90) : iconoLleno(BUS, '#5018D8', 24));
    var s = $('bolSello');
    if (v.sello) { s.src = v.sello; s.style.transform = 'rotate(' + giro(claveDe(v) || 'x') + 'deg)'; mostrar('bolSello', true); } else mostrar('bolSello', false);
    mostrar('bolOtro', l.length > 1);
    $('bolOtro').textContent = 'Viaje ' + (boleto.i + 1) + ' de ' + l.length + '  ›';
    dibujarQR($('qrGrande'), datos.id);
  }
  function abrirBoleto() { boleto.i = 0; pintarBoleto(); mostrar('hojaQR', true); document.body.classList.add('quieto'); }
  function cerrarBoleto() { mostrar('hojaQR', false); document.body.classList.remove('quieto'); }
  $('botonQR').addEventListener('click', abrirBoleto);
  $('cerrarQR').addEventListener('click', cerrarBoleto);
  $('hojaQR').addEventListener('click', function (e) {
    if (e.target === $('hojaQR') || e.target.classList.contains('boleto-giro')) cerrarBoleto();
  });
  $('bolOtro').addEventListener('click', function () { boleto.i = (boleto.i + 1) % Math.max(1, misViajes().length); pintarBoleto(); });
  $('verAventuras').addEventListener('click', function () {
    cerrarBoleto();
    document.querySelector('.barra button[data-tab="tabViajes"]').click();
  });

  /* ---------- primera vez ---------- */
  // Primera vez: si el servidor manda lo que ya tenemos (confirmar), se muestra todo escrito para revisarlo o corregirlo;
  // la cédula va tapada y no se cambia desde aquí. Con un servidor viejo (sin confirmar) se piden solo los datos que faltan.
  var formulario = { todo: false, cedulaYa: '' };
  function mostrarFormulario() {
    var palabras = String(datos.nombre || '').trim().split(/\s+/).filter(Boolean);
    var corte = palabras.length >= 4 ? 2 : 1;
    $('fNombres').value = palabras.slice(0, corte).join(' ');
    $('fApellidos').value = palabras.slice(corte).join(' ');
    $('bHola').textContent = '¡Hola, ' + (palabras[0] || 'viajero') + '!';
    var c = datos.confirmar;
    formulario.todo = !!c;
    formulario.cedulaYa = c ? (c.cedula || '') : '';
    if (c) {
      $('fNacimiento').value = c.nacimiento || '';
      $('fTelefono').value = c.telefono || '';
      $('fCorreo').value = c.correo || '';
      $('cedulaYaTexto').textContent = formulario.cedulaYa;
      var tenemos = !!(c.correo || c.nacimiento || c.telefono || c.cedula);
      $('bTexto').textContent = tenemos ? 'Revisa que tus datos estén bien y corrige lo que haga falta. Solo te lo pedimos esta vez.'
                                        : 'Antes de abrir tu pasaporte, completa tus datos. Solo te lo pedimos esta vez.';
    }
    mostrar('campoNacimiento', formulario.todo || datos.faltan.nacimiento);
    mostrar('campoTelefono', formulario.todo || datos.faltan.telefono);
    mostrar('campoCorreo', formulario.todo || datos.faltan.correo);
    mostrar('campoCedula', formulario.todo ? !formulario.cedulaYa : !!datos.faltan.cedula);
    mostrar('cedulaYa', !!formulario.cedulaYa);
    mostrar('bienvenida', true); mostrar('app', false);
  }
  $('fGuardar').addEventListener('click', function () {
    var err = $('fError'); err.classList.add('oculto');
    var pide = {
      nacimiento: formulario.todo || datos.faltan.nacimiento, telefono: formulario.todo || datos.faltan.telefono,
      correo: formulario.todo || datos.faltan.correo, cedula: formulario.todo ? !formulario.cedulaYa : !!datos.faltan.cedula
    };
    var f = {
      nombres: $('fNombres').value.trim(), apellidos: $('fApellidos').value.trim(),
      nacimiento: pide.nacimiento ? $('fNacimiento').value : '',
      telefono: pide.telefono ? $('fTelefono').value.trim() : '',
      correo: pide.correo ? $('fCorreo').value.trim() : '',
      cedula: pide.cedula ? $('fCedula').value.trim() : ''
    };
    var problema = '';
    if (!f.nombres || !f.apellidos) problema = 'Escribe tus nombres y apellidos.';
    else if (pide.cedula && f.cedula.replace(/[\s.\-]/g, '').length < 6) problema = 'Escribe tu número de cédula o pasaporte.';
    else if (pide.nacimiento && !f.nacimiento) problema = 'Falta tu fecha de nacimiento.';
    else if (pide.telefono && f.telefono.replace(/\D/g, '').length < 9) problema = 'Falta tu número de WhatsApp.';
    else if (pide.correo && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.correo)) problema = 'Revisa tu correo electrónico.';
    else if (!$('fAcepta').checked) problema = 'Acepta el uso de tus datos para continuar.';
    if (problema) { err.textContent = problema; err.classList.remove('oculto'); return; }
    var b = $('fGuardar'); b.disabled = true; b.textContent = 'Guardando…';
    llamar('completarPerfil', token, f.nombres, f.apellidos, f.nacimiento, f.telefono, f.correo, true, $('fNovedades').checked, f.cedula)
      .then(function () { return cargar(true); })
      .catch(function (e) { err.textContent = e.message; err.classList.remove('oculto'); })
      .finally(function () { b.disabled = false; b.textContent = 'Guardar y abrir mi pasaporte'; });
  });

  /* ---------- inicio ---------- */
  /* Animación de la tapa (pedido de Jordan, 2 dic): entra con brillo y, al tocarla, se abre como un pasaporte de verdad.
   * Con «reducir movimiento» en el celular no se anima. */
  function sinMovimiento() { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function mostrarPortada() {
    var p = $('portada');
    p.classList.remove('entrando', 'abriendo');
    mostrar('portada', true);
    if (!sinMovimiento()) { void p.offsetWidth; p.classList.add('entrando'); }
  }
  function abrir() {
    var p = $('portada'), visible = !p.classList.contains('oculto');
    try { sessionStorage.setItem('pasaporteAbierto', '1'); } catch (e) {}
    if (datos) { if (datos.perfilCompleto) { mostrar('bienvenida', false); mostrar('app', true); } else mostrarFormulario(); }
    if (!visible || !datos || sinMovimiento() || p.classList.contains('abriendo')) { if (!p.classList.contains('abriendo')) { p.classList.remove('entrando'); mostrar('portada', false); } return; }
    var hecho = false;
    var fin = function () { if (hecho) return; hecho = true; p.classList.remove('abriendo', 'entrando'); mostrar('portada', false); };
    p.addEventListener('animationend', function alTerminar(e) {
      if (e.target === p && e.animationName === 'abrirTapa') { p.removeEventListener('animationend', alTerminar); fin(); }
    });
    p.classList.add('abriendo');
    setTimeout(fin, 1200);
  }
  $('portada').addEventListener('click', abrir);

  function cargar(directo) {
    return llamar('pasaporte', token).then(function (d) {
      datos = d; estado('');
      pintar();
      var yaAbierto = false;
      try { yaAbierto = sessionStorage.getItem('pasaporteAbierto') === '1'; } catch (e) {}
      if (directo || yaAbierto) abrir(); else mostrarPortada();
    }).catch(function (e) {
      estado(e.codigo === 'PASAPORTE' ? e.message : (e.message || 'No pudimos abrir tu pasaporte.'));
    });
  }

  /* ---------- se actualiza sola (también desde el ícono de inicio del celular) ----------
   * Al abrir el pasaporte y cada vez que vuelve a la pantalla, mira version.json sin caché. Si hay una
   * versión más nueva que esta, recarga con «&v=N» en la dirección: así el celular no usa la copia
   * guardada de la página. IMPORTANTE: cada vez que se cambie la página, subir VERSION aquí y en version.json. */
  var VERSION = 20;
  function revisarVersion() {
    if (subiendo || !token) return;
    fetch('version.json?nc=' + Date.now(), { cache: 'no-store', credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) {
        var nueva = j && parseInt(j.v, 10);
        if (!nueva || nueva <= VERSION) return;
        var marca = 'pasaporteRecargado' + nueva;
        try { if (sessionStorage.getItem(marca)) return; sessionStorage.setItem(marca, '1'); } catch (e) { return; }
        window.location.replace(window.location.pathname + '?t=' + encodeURIComponent(token) + '&v=' + nueva);
      })
      .catch(function () {});
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') revisarVersion(); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) revisarVersion(); });

  if (!token) estado('Abre tu pasaporte con el link que te mandó Explore It por WhatsApp.');
  else { cargar(false); revisarVersion(); }
})();
