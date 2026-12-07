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

  /* ---------- idioma: español o inglés (turistas extranjeros; pedido de Jordan, 2 dic 2026) ----------
   * La primera vez sale el idioma del celular y arriba del formulario puede cambiarlo («Español | English»);
   * también abajo del pasaporte. Se guarda en su fila de Viajeros (columna S): con eso su pase de Wallet y sus
   * avisos salen en ese idioma. Los textos en inglés están en EN, con el texto en español como clave. */
  function idiomaCelular() {
    var l = '';
    try { l = String((navigator.languages && navigator.languages[0]) || navigator.language || ''); } catch (e) { l = ''; }
    return !l || /^es\b/i.test(l) ? 'es' : 'en';
  }
  var LANG = leer('idioma');
  if (LANG !== 'es' && LANG !== 'en') LANG = idiomaCelular();

  var EN = {
    // carga y errores
    'Abriendo tu pasaporte…': 'Opening your passport…',
    'El servidor no respondió bien. Intenta otra vez.': 'The server did not respond properly. Please try again.',
    'Algo falló. Intenta otra vez.': 'Something went wrong. Please try again.',
    'No hay conexión. Revisa el internet e intenta otra vez.': 'No connection. Check your internet and try again.',
    'No pudimos abrir tu pasaporte.': "We couldn't open your passport.",
    'Abre tu pasaporte con el link que te mandó Explore It por WhatsApp.': 'Open your passport with the link Explore It sent you on WhatsApp.',
    'Este link de pasaporte no existe. Pídele el tuyo a Explore It.': "This passport link doesn't exist. Ask Explore It for yours.",
    'Algo falló en el servidor. Intenta otra vez en un momento.': 'Something went wrong on our server. Please try again in a moment.',
    'Pedido inválido.': 'Invalid request.',
    'Hay otro registro en curso. Intenta otra vez en unos segundos.': 'Another update is in progress. Please try again in a few seconds.',
    'Revisa tus nombres y apellidos.': 'Check your first and last names.',
    'Revisa tu fecha de nacimiento.': 'Check your date of birth.',
    'Para guardar tus datos necesitamos que aceptes su uso.': 'To save your details, we need you to accept how we use them.',
    'Revisa tu número de WhatsApp.': 'Check your WhatsApp number.',
    'Revisa tu correo electrónico.': 'Check your email.',
    'Falta tu fecha de nacimiento.': 'Your date of birth is missing.',
    'Revisa tu número de cédula o pasaporte.': 'Check your ID or passport number.',
    'Por ahora no podemos crear más pases de Wallet. Tu pasaporte web funciona igual: muéstrale ese QR al guía.': "We can't create more Wallet passes right now. Your web passport works just the same: show that QR to your guide.",
    'No se pudo crear tu pase. Intenta otra vez en un momento.': "We couldn't create your pass. Please try again in a moment.",
    'El archivo llegó incompleto. Vuelve a subirlo.': 'The file arrived incomplete. Please upload it again.',
    'El archivo todavía no termina de subir.': "The file hasn't finished uploading yet.",
    'Ese archivo no es una foto ni un video.': "That file isn't a photo or a video.",
    'Esta subida ya venció. Vuelve a elegir el archivo.': 'This upload expired. Please choose the file again.',
    'No encontré ese archivo.': "I couldn't find that file.",
    'No se pudo empezar a subir. Intenta otra vez en un momento.': "The upload couldn't start. Please try again in a moment.",
    'Se cortó la subida. Intenta otra vez.': 'The upload was interrupted. Please try again.',
    'Subiste muchísimo en poco tiempo. Sigue en unas horas.': "You've uploaded a lot in a short time. Continue in a few hours.",
    'Todavía no tienes este sello.': "You don't have this stamp yet.",
    // título y portada
    'Pasaporte Explore It': 'Explore It Passport',
    'Abrir mi pasaporte': 'Open my passport',
    // primera vez
    'PASAPORTE': 'PASSPORT',
    'PASAPORTE INFINITY': 'INFINITY PASSPORT',
    '¡Hola!': 'Hi!',
    '¡Hola, {nombre}!': 'Hi, {nombre}!',
    'viajero': 'traveler',
    'Antes de abrir tu pasaporte, completa tus datos. Solo te lo pedimos esta vez.': 'Before you open your passport, fill in your details. We only ask this once.',
    'Revisa que tus datos estén bien y corrige lo que haga falta. Solo te lo pedimos esta vez.': 'Check that your details are right and fix anything that needs it. We only ask this once.',
    'Nombres': 'First name(s)',
    'Apellidos': 'Last name(s)',
    'Cédula o pasaporte': 'ID or passport number',
    'Si no es la tuya, escríbenos al WhatsApp +593 96 080 0480.': "If it isn't yours, message us on WhatsApp at +593 96 080 0480.",
    'Fecha de nacimiento': 'Date of birth',
    'En tu cumpleaños te llega un regalo de Explore It.': 'On your birthday you get a gift from Explore It.',
    'Si tu número no es de Ecuador, ponle el código de tu país (por ejemplo, +1).': "If your number isn't from Ecuador, include your country code (for example, +1).",
    'Correo electrónico': 'Email',
    'Acepto que Explore It guarde mis datos para mi pasaporte y mis viajes.': 'I agree that Explore It may store my details for my passport and my trips.',
    'Quiero recibir salidas nuevas y promociones por WhatsApp o correo (opcional).': 'I want to get new trips and deals by WhatsApp or email (optional).',
    'Guardar y abrir mi pasaporte': 'Save and open my passport',
    'Guardando…': 'Saving…',
    'Tus datos solo los ve Explore It. No los compartimos.': 'Only Explore It sees your details. We never share them.',
    'Escribe tus nombres y apellidos.': 'Enter your first and last names.',
    'Escribe tu número de cédula o pasaporte.': 'Enter your ID or passport number.',
    'Falta tu número de WhatsApp.': 'Your WhatsApp number is missing.',
    'Acepta el uso de tus datos para continuar.': 'Accept the use of your details to continue.',
    '0912345678': 'AB1234567',
    '099 123 4567': '+1 555 123 4567',
    'tucorreo@gmail.com': 'you@email.com',
    // pasaporte
    'N.º {id}': 'No. {id}',
    'Cambiar tu foto de perfil': 'Change your profile photo',
    'Nivel {n} · {nombre}': 'Level {n} · {nombre}',
    'Viajero nuevo': 'New traveler',
    'Viajero': 'Traveler', 'Explorador': 'Explorer', 'Leyenda': 'Legend',
    'Viajando con Explore It desde {fecha}': 'Traveling with Explore It since {fecha}',
    'viajes': 'trips', 'sellos': 'stamps', 'país': 'country', 'países': 'countries',
    'Tu QR para el check-in': 'Your check-in QR',
    'Muéstraselo al guía el día del viaje': 'Show it to your guide on the day of the trip',
    'Aún no tienes viajes reservados': "You don't have any trips booked yet",
    'Ver mi pase de Wallet': 'View my Wallet pass',
    'Agregar a Apple Wallet': 'Add to Apple Wallet',
    'Agregar a Google Wallet': 'Add to Google Wallet',
    'Agregar a mi Wallet': 'Add to my Wallet',
    'Preparando tu pase…': 'Preparing your pass…',
    'No se pudo abrir tu pase. Intenta otra vez.': "We couldn't open your pass. Please try again.",
    '¡Desbloqueado! Se aplica en tu próxima reserva.': 'Unlocked! It applies to your next booking.',
    'Te falta 1 sello para desbloquearlo.': '1 more stamp to unlock it.',
    'Te faltan {n} sellos para desbloquearlo.': '{n} more stamps to unlock it.',
    'a 1 sello': 'at 1 stamp', 'a los {n} sellos': 'at {n} stamps',
    'Ecuador · {c}': 'Ecuador · {c}',
    'El mundo · {c}': 'The world · {c}',
    'Sello {nombre}': 'Stamp: {nombre}',
    'Ver los recuerdos de {nombre}': 'See your memories from {nombre}',
    'Pasaporte físico': 'Paper passport',
    // premios de viajes
    'Buff Explore It': 'Explore It buff',
    'Taza Explore It': 'Explore It mug',
    '10 % en campamentos y full days, y 5 % en paquetes de 3 y 4 días': '10% off camping trips and full days, 5% off 3- and 4-day packages',
    'Rompevientos negra Explore It': 'Black Explore It windbreaker',
    'Camping gratis': 'Free camping trip',
    '25 % de descuento en un viaje internacional': '25% off an international trip',
    // viajes
    'PRÓXIMOS VIAJES': 'UPCOMING TRIPS',
    '¿A dónde vamos ahora?': 'Where are we going next?',
    'Toca un viaje para ver su PDF con el itinerario.': 'Tap a trip to see its PDF with the itinerary (in Spanish).',
    'Hola, quiero información del viaje {viaje} ({fecha}) 🙌': "Hi! I'd like information about the {viaje} trip ({fecha}) 🙌",
    'Reservado': 'Booked', 'Internacional': 'International', 'Ecuador': 'Ecuador',
    '+{n} fecha': '+{n} date', '+{n} fechas': '+{n} dates',
    'Sello que ganas': 'Stamp you earn',
    'Tu próxima salida': 'Your next trip', 'Tus próximas salidas': 'Your next trips',
    'Próximas salidas': 'Upcoming departures',
    'Pronto anunciamos nuevas salidas.': 'New departures coming soon.',
    // recompensas
    'RECOMPENSAS': 'REWARDS',
    'Eres {nombre}': "You're a {nombre}",
    '¡Bienvenido a tu pasaporte!': 'Welcome to your passport!',
    'Tu beneficio: {b}. ': 'Your perk: {b}. ',
    '5 % de descuento siempre': '5% off, always', '10 % de descuento siempre': '10% off, always',
    'Te falta 1 sello para llegar a {nombre}': '1 more stamp to reach {nombre}',
    'Te faltan {n} sellos para llegar a {nombre}': '{n} more stamps to reach {nombre}',
    'Llegaste al nivel más alto. ¡Eres leyenda!': "You reached the top level. You're a legend!",
    'Socio Infinity: tus viajes nacionales son ilimitados.': 'Infinity member: your national trips are unlimited.',
    '{a}–{b} sellos': '{a}–{b} stamps', '{a} o más': '{a} or more',
    '{b} siempre': '{b} off, always',
    'Explorador que trajiste': 'Explorer you brought', 'Exploradores que trajiste': 'Explorers you brought',
    'explorador que trajiste': 'explorer you brought', 'exploradores que trajiste': 'explorers you brought',
    'Toca para ver tus referidos y beneficios.': 'Tap to see your referrals and perks.',
    'Tienes ${d} de crédito. Ganas ${p} por cada explorador que traigas.': 'You have ${d} in credit. You earn ${p} for every explorer you bring.',
    'Ganas ${p} de crédito por cada explorador que traigas. Toca para ver cómo.': 'Earn ${p} in credit for every explorer you bring. Tap to see how.',
    '¡Gracias por compartir Explore It! Toca para ver tus referidos.': 'Thanks for sharing Explore It! Tap to see your referrals.',
    'Invita a tus amigos a viajar. Toca para ver cómo.': 'Invite your friends to travel. Tap to see how.',
    'Premios por viajes': 'Rewards for trips',
    '{n} SELLO': '{n} STAMP', '{n} SELLOS': '{n} STAMPS',
    'Desbloqueado': 'Unlocked',
    'Te falta 1 sello': '1 stamp to go', 'Te faltan {n} sellos': '{n} stamps to go',
    'Como socio Infinity, tus viajes nacionales ya son ilimitados: los premios, los descuentos por nivel y el crédito por referidos no aplican para el Infinity.': 'As an Infinity member, your national trips are already unlimited: rewards, level discounts and referral credit do not apply to Infinity.',
    'Ganas tu sello cuando el guía escanea tu QR en la salida.': 'You earn your stamp when the guide scans your QR at departure.',
    'Tus sellos no vencen. El premio se usa en tu siguiente reserva.': 'Your stamps never expire. You use each reward on your next booking.',
    'Los premios cuentan tus viajes desde diciembre de 2026, cuando lanzamos el pasaporte. Tus viajes anteriores suman para tu nivel y tus sellos.': 'Rewards count your trips since December 2026, when we launched the passport. Your earlier trips count toward your level and your stamps.',
    // referidos
    'Tus referidos': 'Your referrals',
    'REFERIDOS': 'REFERRALS',
    'Tu código de referido': 'Your referral code',
    'Invitar a un amigo por WhatsApp': 'Invite a friend on WhatsApp',
    '¡Vente a viajar conmigo con Explore It! Escríbeles al WhatsApp +593 96 080 0480 y diles que vas de parte de {nombre} (código {id}). https://wa.me/593960800480': "Come travel with me with Explore It! Message them on WhatsApp at +593 96 080 0480 and tell them {nombre} sent you (code {id}). https://wa.me/593960800480",
    'Tu amigo le escribe a Explore It con tu código y, el día del viaje, el guía lo anota en tu pasaporte.': 'Your friend messages Explore It with your code and, on the day of the trip, the guide adds them to your passport.',
    'Beneficios por traer exploradores': 'Perks for bringing explorers',
    'Tu crédito para tu próxima reserva': 'Your credit for your next booking',
    '{n} EXPLORADOR': '{n} EXPLORER', '{n} EXPLORADORES': '{n} EXPLORERS',
    'Te falta 1 explorador': '1 explorer to go', 'Te faltan {n} exploradores': '{n} explorers to go',
    'Ganas ${p} por cada explorador que traigas': 'You earn ${p} for every explorer you bring',
    ' (ya usaste ${u} de ${g}).': ' (you already used ${u} of ${g}).',
    '. Se descuenta de tu próxima reserva.': '. It comes off your next booking.',
    'Muy pronto vas a ganar premios por cada explorador que traigas. Ya los estamos contando.': "Very soon you'll earn rewards for every explorer you bring. We're already counting them.",
    'Como socio Infinity, tus exploradores tienen 10 % de descuento en tours nacionales. El crédito por referidos no aplica para el Infinity.': 'As an Infinity member, your explorers get 10% off national tours. Referral credit does not apply to Infinity.',
    'Tus viajes con exploradores': 'Your trips with explorers',
    'Todavía no hay viajes con exploradores. ¡El primero puede ser el próximo!': 'No trips with explorers yet. The first one could be your next!',
    'Kit de stickers Explore It': 'Explore It sticker kit',
    '10 % en tu próximo viaje nacional': '10% off your next national trip',
    'Un full day gratis, a elección': 'A free full-day trip of your choice',
    'Cerrar': 'Close',
    // navegación
    'Secciones del pasaporte': 'Passport sections',
    'Pasaporte': 'Passport', 'Viajes': 'Trips', 'Premios': 'Rewards',
    // pase de abordar
    'Tu pase de abordar para el check-in': 'Your boarding pass for check-in',
    'PASE DE ABORDAR': 'BOARDING PASS', 'DESDE': 'FROM', 'HACIA': 'TO', 'PASAJERO': 'PASSENGER', 'FECHA': 'DATE',
    'Aún no has planeado ningún viaje': "You haven't planned any trips yet",
    'Cuando reserves, aquí aparece tu pase de abordar con el QR para el check-in.': 'Once you book, your boarding pass with the check-in QR shows up here.',
    '¿Te gustaría ver las aventuras disponibles?': 'Want to see the adventures available?',
    'Código QR para el check-in': 'Check-in QR code',
    'Muéstraselo al guía · sube el brillo': 'Show it to your guide · turn up the brightness',
    'Tu próximo sello': 'Your next stamp',
    'Viaje {i} de {n}  ›': 'Trip {i} of {n}  ›',
    // foto de perfil
    'Tu foto de perfil': 'Your profile photo',
    'Tu foto de pasaporte': 'Your passport photo',
    'Muévela con el dedo y acércala con la barra.': 'Drag it with your finger and zoom with the slider.',
    'Vista previa de tu foto': 'Preview of your photo',
    'Acercar la foto': 'Zoom the photo',
    'Usar esta foto': 'Use this photo',
    'Elegir otra': 'Choose another',
    'Elige una foto.': 'Choose a photo.',
    'Subiendo…': 'Uploading…',
    'Subiendo… {p} %': 'Uploading… {p}%',
    '¡Listo! Ya tienes foto en tu pasaporte.': 'Done! Your passport has a photo now.',
    'No se pudo subir. Intenta otra vez.': "Couldn't upload. Please try again.",
    'No pude abrir esa foto. Prueba con otra.': "I couldn't open that photo. Try another one.",
    'No pude leer el archivo.': "I couldn't read the file.",
    'La subida no terminó. Intenta otra vez.': "The upload didn't finish. Please try again.",
    // recuerdos
    'Recuerdos del sello': 'Stamp memories',
    'SELLO': 'STAMP', 'SELLO N.º {n}': 'STAMP NO. {n}',
    'Del pasaporte físico': 'From your paper passport',
    'Abriendo tus recuerdos…': 'Opening your memories…',
    ' · Guía: {g}': ' · Guide: {g}',
    ' · {n} visitas': ' · {n} visits',
    'Del viaje': 'From the trip', 'Mías': 'Mine',
    'Del viaje · {n}': 'From the trip · {n}', 'Mías · {n}': 'Mine · {n}',
    'Ver el recuerdo': 'Play the memory', 'Pausar el recuerdo': 'Pause the memory',
    'RECUERDO': 'MEMORY', 'TU RECUERDO': 'YOUR MEMORY',
    'Descargar video': 'Download video',
    'Dale ♥ a tus favoritas y aquí se arma tu propio recuerdo.': 'Tap ♥ on your favorites and your own memory video builds itself here.',
    'Tu navegador no puede armar el video. Prueba con Safari o Chrome actualizados.': "Your browser can't make the video. Try an up-to-date Safari or Chrome.",
    'No se pudo armar el video. Intenta otra vez.': "We couldn't make the video. Please try again.",
    'Armando tu video…': 'Making your video…', 'Tu video está listo': 'Your video is ready',
    'Toca el botón y elige «Guardar video» para que quede en tus fotos.': 'Tap the button and choose "Save Video" to keep it in your photos.',
    'Déjalo en esta pantalla hasta que termine · {a} de {b} s': 'Stay on this screen until it finishes · {a} of {b} s',
    '¡Listo! Se descargó tu video.': 'Done! Your video was downloaded.',
    'Del equipo de Explore It · {n}': 'From the Explore It team · {n}', 'Del grupo · {n}': 'From the group · {n}',
    'Subida por ti': 'Uploaded by you', 'Subida por {nombre}': 'Uploaded by {nombre}', 'alguien del grupo': 'someone in the group',
    'Fotos y videos del equipo de Explore It y de los que fueron contigo, solo para los viajeros de esta salida. Dale ♥ a las que te gusten y se guardan en «Mías».': 'Photos and videos from the Explore It team and from the people who traveled with you, only for travelers on this trip. Tap ♥ on the ones you like and they are saved in "Mine".',
    'Esto lo subieron los que fueron contigo. Cuando Explore It suba las fotos y videos de esta salida, también van a aparecer aquí.': 'These were uploaded by the people who traveled with you. When Explore It uploads the photos and videos from this trip, they will show up here too.',
    'Sube tus fotos y videos de este viaje. También los verán los que fueron contigo, en «Del viaje».': 'Upload your photos and videos from this trip. The people who traveled with you will see them too, in "From the trip".',
    'Ver video': 'View video', 'Ver foto': 'View photo',
    'No se subió': 'Not uploaded', ' Toca para reintentar.': ' Tap to retry.',
    'En cola': 'Queued', 'Preparando…': 'Preparing…',
    'Fotos y videos del equipo de Explore It, solo para los viajeros de esta salida.': 'Photos and videos from the Explore It team, only for travelers on this trip.',
    'Cuando Explore It suba las fotos y videos de esta salida, van a aparecer aquí.': 'When Explore It uploads the photos and videos from this trip, they will show up here.',
    'Subir': 'Upload',
    'Subiendo… no cierres esta página hasta que termine.': "Uploading… don't close this page until it's done.",
    'Sube tus fotos y videos de este viaje. Se guardan en Explore It y solo se ven desde tu pasaporte.': 'Upload your photos and videos from this trip. They are saved with Explore It and only show in your passport.',
    'Un video pesa más de 1 GB: recórtalo y vuelve a subirlo.': 'One video is over 1 GB: trim it and upload it again.',
    '{n} videos pesan más de 1 GB: recórtalos y vuelve a subirlos.': '{n} videos are over 1 GB: trim them and upload them again.',
    'Se cortó la subida.': 'The upload was interrupted.',
    '¡Listo! Tus recuerdos ya están en tu pasaporte.': 'Done! Your memories are now in your passport.',
    // visor
    'Foto o video': 'Photo or video', 'Foto': 'Photo', 'Video': 'Video',
    'Eliminar': 'Delete', 'Anterior': 'Previous', 'Siguiente': 'Next',
    '{i} de {n}': '{i} of {n}',
    '¿Eliminar este video de tu pasaporte?': 'Delete this video from your passport?',
    '¿Eliminar esta foto de tu pasaporte?': 'Delete this photo from your passport?',
    'Eliminado.': 'Deleted.',
    // seleccionar, favoritas y descargar
    'Seleccionar': 'Select', 'Cancelar': 'Cancel', '1 elegida': '1 selected', '{n} elegidas': '{n} selected',
    'Toca las fotos y videos que quieras': 'Tap the photos and videos you want',
    'Ver': 'View', 'Favoritas': 'Favorite', 'Quitar': 'Remove', 'Descargar': 'Download', 'Descarga': 'Download',
    'Favorita': 'Favorite', 'Elegida': 'Selected', 'Elegir': 'Select',
    'Tus favoritas · {n}': 'Your favorites · {n}', 'Subidas por ti': 'Uploaded by you',
    'Guardada en «Mías» ♥': 'Saved to "Mine" ♥', '{n} guardadas en «Mías» ♥': '{n} saved to "Mine" ♥',
    'Quitada de «Mías»': 'Removed from "Mine"', '{n} quitadas de «Mías»': '{n} removed from "Mine"',
    'Listo para guardar': 'Ready to save',
    'Descargando 1 foto…': 'Downloading 1 photo…', 'Descargando {n} fotos…': 'Downloading {n} photos…',
    'Descargando 1 video…': 'Downloading 1 video…', 'Descargando {n} videos…': 'Downloading {n} videos…',
    'Descargando 1 archivo…': 'Downloading 1 file…', 'Descargando {n} archivos…': 'Downloading {n} files…', '{a} de {b} MB': '{a} of {b} MB',
    ' Luego sigue 1 video más.': ' Then 1 more video.', ' Luego siguen {n} videos más.': ' Then {n} more videos.',
    ' Luego sigue 1 archivo más.': ' Then 1 more file.', ' Luego siguen {n} archivos más.': ' Then {n} more files.',
    'Guardar 1 video en tu celular': 'Save 1 video to your phone', 'Guardar {n} videos en tu celular': 'Save {n} videos to your phone',
    'Guardar 1 archivo en tu celular': 'Save 1 file to your phone', 'Guardar {n} archivos en tu celular': 'Save {n} files to your phone',
    ' Luego sigue 1 foto más.': ' Then 1 more photo.', ' Luego siguen {n} fotos más.': ' Then {n} more photos.',
    ' Después, el video.': ' Then the video.', ' Después, los {n} videos.': ' Then the {n} videos.',
    'Guardar 1 foto en tu celular': 'Save 1 photo to your phone', 'Guardar {n} fotos en tu celular': 'Save {n} photos to your phone',
    'Falta 1 video': '1 video left', 'Faltan {n} videos': '{n} videos left',
    'Los videos se descargan uno por uno y quedan en Archivos › Descargas. Desde ahí: Compartir › Guardar video.': 'Videos download one at a time to Files › Downloads. From there: Share › Save Video.',
    'Descargar video {i} de {n} · {mb} MB': 'Download video {i} of {n} · {mb} MB',
    'Tu video se está descargando: queda en Archivos › Descargas.': 'Your video is downloading: it goes to Files › Downloads.',
    'Tu video se está descargando.': 'Your video is downloading.',
    'No se pudo descargar 1 foto. Intenta otra vez.': "1 photo couldn't be downloaded. Try again.",
    'No se pudieron descargar {n} fotos. Intenta otra vez.': "{n} photos couldn't be downloaded. Try again.",
    '¡Listo! Ya está en tu celular, y 1 video quedó en Archivos › Descargas.': "Done! It's on your phone, and 1 video went to Files › Downloads.",
    '¡Listo! Ya está en tu celular, y {n} videos quedaron en Archivos › Descargas.': "Done! It's on your phone, and {n} videos went to Files › Downloads.",
    'Toca el botón y elige «Guardar» para que queden en tus fotos.': 'Tap the button and choose "Save" to keep them in your photos.',
    '¡Listo! Ya está en tu celular.': "Done! It's on your phone now.", '¡Listo! Ya están en tu celular.': "Done! They're on your phone now.",
    '¡Listo! Se descargó 1 archivo.': 'Done! 1 file downloaded.', '¡Listo! Se descargaron {n} archivos.': 'Done! {n} files downloaded.',
    'No encontré esa foto en el álbum.': "I couldn't find that photo in the album.",
    'Fotos y videos del equipo de Explore It, solo para los viajeros de esta salida. Dale ♥ a las que te gusten y se guardan en «Mías».': 'Photos and videos from the Explore It team, only for travelers on this trip. Tap ♥ on the ones you like and they are saved in "Mine".',
    // pasaporte primero y sin internet
    'Completa tus datos': 'Complete your details',
    'Te toma un minuto y en tu cumpleaños te llega un regalo de Explore It.': 'It takes a minute, and on your birthday you get a gift from Explore It.',
    'Ahora no, ver mi pasaporte': 'Not now, show my passport',
    'Sin conexión: estás viendo tu pasaporte guardado.': "You're offline: showing your saved passport."
  };

  function t(s, v) {
    var r = (LANG === 'en' && Object.prototype.hasOwnProperty.call(EN, s)) ? EN[s] : s;
    return v ? r.replace(/\{(\w+)\}/g, function (m, k) { return v[k] !== undefined && v[k] !== null ? String(v[k]) : m; }) : r;
  }
  /** «Te faltan {n} sellos» / «Te falta 1 sello», ya traducido. */
  function tn(n, uno, varios, v) { var o = v || {}; o.n = n; return t(n === 1 ? uno : varios, o); }
  var MESES_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var MESES_ES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  /** «diciembre de 2026» (lo arma el servidor) → «December 2026». */
  function mesYAnio(texto) {
    var m = String(texto || '').match(/^([a-záéíóú]+) de (\d{4})$/i), i = m ? MESES_ES_LARGOS.indexOf(m[1].toLowerCase()) : -1;
    return LANG === 'en' && i >= 0 ? MESES_EN[i] + ' ' + m[2] : String(texto || '');
  }
  /** Rango de un nivel que manda el servidor («1–4 sellos», «10 o más»). */
  function tRango(r) {
    var a = String(r || '').match(/^(\d+)–(\d+) sellos$/), b = String(r || '').match(/^(\d+) o más$/);
    return a ? t('{a}–{b} sellos', { a: a[1], b: a[2] }) : (b ? t('{a} o más', { a: b[1] }) : String(r || ''));
  }
  function porcentaje(x) { return LANG === 'en' ? String(x).replace(/(\d) %/g, '$1%') : String(x); }

  // Textos fijos de la página: los que tienen data-t y los atributos aria-label y placeholder
  var fijos = [], atributos = [];
  Array.prototype.forEach.call(document.querySelectorAll('[data-t]'), function (n) { fijos.push({ n: n, es: n.textContent }); });
  Array.prototype.forEach.call(document.querySelectorAll('[aria-label], [placeholder]'), function (n) {
    ['aria-label', 'placeholder'].forEach(function (a) { if (n.hasAttribute(a)) atributos.push({ n: n, a: a, es: n.getAttribute(a) }); });
  });
  function aplicarIdioma() {
    document.documentElement.lang = LANG;
    document.title = t('Pasaporte Explore It');
    fijos.forEach(function (x) { x.n.textContent = t(x.es); });
    atributos.forEach(function (x) { x.n.setAttribute(x.a, t(x.es)); });
    Array.prototype.forEach.call(document.querySelectorAll('[data-idioma]'), function (b) {
      var si = b.getAttribute('data-idioma') === LANG;
      b.classList.toggle('activo', si); b.setAttribute('aria-pressed', si ? 'true' : 'false');
    });
  }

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
      return r.json().catch(function () { throw nuevoError(t('El servidor no respondió bien. Intenta otra vez.')); });
    }).then(function (j) {
      if (!j || !j.ok) throw nuevoError(t((j && j.error) || 'Algo falló. Intenta otra vez.'), j && j.codigo);
      return j.datos;
    }, function (e) {
      if (e && typeof e.codigo === 'string') throw e;
      throw nuevoError(t('No hay conexión. Revisa el internet e intenta otra vez.'));
    }).finally(function () { if (reloj) clearTimeout(reloj); });
  }

  var MESES_ES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  var MESES_EN_CORTOS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function partes(f) { var m = String(f || '').match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? { d: +m[1], m: +m[2], a: m[3] } : null; }
  /** «09/01/2027 al 10/01/2027» → «9 – 10 ene 2027» (en inglés, «9 – 10 Jan 2027») */
  function fechaBonita(f) {
    var MESES = LANG === 'en' ? MESES_EN_CORTOS : MESES_ES;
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
    $('pId').textContent = t('N.º {id}', { id: d.id }); $('bId').textContent = t('N.º {id}', { id: d.id }); $('qrId').textContent = d.id;
    $('pNombre').textContent = d.nombre; $('qrNombre').textContent = d.nombre;
    $('vNombre').textContent = d.nombre; $('rNombre').textContent = d.nombre;
    $('pIniciales').textContent = iniciales(d.nombre);
    pintarAvatar();
    $('pNivel').textContent = d.nivel.num ? t('Nivel {n} · {nombre}', { n: d.nivel.num, nombre: t(d.nivel.nombre) }) : t('Viajero nuevo');
    // Socios del Infinity: el pasaporte toma el degradado de la campaña y dice «Infinity».
    document.body.classList.toggle('infinity', !!d.infinity);
    $('pEtiqueta').textContent = t(d.infinity ? 'PASAPORTE INFINITY' : 'PASAPORTE');
    $('pDesde').textContent = d.viajandoDesde ? t('Viajando con Explore It desde {fecha}', { fecha: mesYAnio(d.viajandoDesde) }) : '';
    mostrar('pDesde', !!d.viajandoDesde);
    $('pViajes').textContent = d.viajes; $('pSellos').textContent = d.coleccion; $('pTotal').textContent = '/' + d.total;
    $('pPaises').textContent = d.paises; $('pPaisesTxt').textContent = t(d.paises === 1 ? 'país' : 'países');
    mostrar('tarjetaDatos', !d.perfilCompleto);
    pintarPremioCercano(); pintarSellos(); pintarViajes(); pintarPremios(); pintarWallet(); pintarTarjetaQR();
    dibujarQR($('qrMini'), d.id);
  }

  /* ---------- pase de Wallet (se crea solo cuando el viajero lo pide) ---------- */
  var SISTEMA = (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1))
    ? 'apple' : (/Android/i.test(navigator.userAgent) ? 'google' : '');
  function textoWallet() {
    if (datos && datos.wallet) return t('Ver mi pase de Wallet');
    return t(SISTEMA === 'apple' ? 'Agregar a Apple Wallet' : (SISTEMA === 'google' ? 'Agregar a Google Wallet' : 'Agregar a mi Wallet'));
  }
  function pintarWallet() { $('walletTexto').textContent = textoWallet(); mostrar('botonWallet', true); }
  $('botonWallet').addEventListener('click', function () {
    var b = $('botonWallet'), err = $('walletError');
    if (b.disabled) return;
    err.classList.add('oculto');
    b.disabled = true; $('walletTexto').textContent = t('Preparando tu pase…');
    // El pase se crea en el idioma guardado: si el que ve en pantalla todavía no se guardó, se guarda antes
    var antes = datos.idioma === LANG ? Promise.resolve() : llamar('idioma', token, LANG).then(function () { datos.idioma = LANG; }, function () {});
    antes.then(function () { return llamar('wallet', token); }).then(function (r) {
      datos.wallet = true;
      var destino = (SISTEMA === 'apple' && r.apple) || (SISTEMA === 'google' && r.google) || r.link;
      if (!/^https:\/\/(api|app)\.epasscard\.com\//.test(String(destino || ''))) throw nuevoError(t('No se pudo abrir tu pase. Intenta otra vez.'));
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
    var texto = p.listo ? t('¡Desbloqueado! Se aplica en tu próxima reserva.') : tn(faltan, 'Te falta 1 sello para desbloquearlo.', 'Te faltan {n} sellos para desbloquearlo.');
    caja.appendChild(icono);
    caja.appendChild(el('div', { clase: 'tarjeta-textos', estilo: { gap: '6px' } }, [
      el('div', { clase: 'premio-fila' }, [el('b', { texto: t(p.premio) }), el('small', { texto: tn(p.sellos, 'a 1 sello', 'a los {n} sellos') })]),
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
    $('segEc').textContent = t('Ecuador · {c}', { c: cuenta(ec) }); $('segMu').textContent = t('El mundo · {c}', { c: cuenta(mu) });
    lista.forEach(function (s) {
      var celda;
      if (s.ganado) {
        var img = el('img', { attrs: { src: s.img, alt: t('Sello {nombre}', { nombre: s.nombre }), loading: 'lazy' }, estilo: { '--r': giro(s.clave) + 'deg', transform: 'rotate(' + giro(s.clave) + 'deg)' } });
        if (vistos.indexOf(s.clave) < 0) img.className = 'sello-nuevo';
        celda = el('button', { clase: 'celda', attrs: { type: 'button', 'aria-label': t('Ver los recuerdos de {nombre}', { nombre: s.nombre }) } },
          [img, el('span', { clase: 'fecha', texto: s.fisico ? t('Pasaporte físico') : fechaBonita(s.fecha) + (s.veces > 1 ? ' · x' + s.veces : '') })]);
        celda.addEventListener('click', function () { abrirRecuerdo(s); });
      } else {
        celda = el('div', { clase: 'celda' }, [el('div', { clase: 'falta', texto: '?' }), el('span', { clase: 'nombre', texto: s.nombre })]);
      }
      grid.appendChild(celda);
    });
    guardar('sellosVistos', datos.sellos.filter(function (s) { return s.ganado; }).map(function (s) { return s.clave; }).join(','));
  }

  function tarjetaViaje(v) {
    var link = v.pdf || ('https://wa.me/' + WHATSAPP_EXPLOREIT + '?text=' + encodeURIComponent(t('Hola, quiero información del viaje {viaje} ({fecha}) 🙌', { viaje: v.viaje, fecha: fechaBonita(v.fecha) })));
    var foto = el('img', { clase: 'viaje-foto' + (v.foto ? '' : ' sello'), attrs: { src: v.foto || v.sello, alt: v.viaje, loading: 'lazy' } });
    foto.addEventListener('error', function () { if (foto.src !== v.sello && v.sello) { foto.src = v.sello; foto.classList.add('sello'); } });
    var chips = el('div', { clase: 'viaje-chips' }, [
      v.reservado ? el('span', { clase: 'chip lleno', texto: t('Reservado') }) : el('span', { clase: 'chip', texto: t(v.internacional ? 'Internacional' : 'Ecuador') }),
      v.masFechas ? el('span', { clase: 'chip', texto: tn(v.masFechas, '+{n} fecha', '+{n} fechas') }) : null,
      v.sello ? el('img', { clase: 'viaje-sello', attrs: { src: v.sello, alt: t('Sello que ganas'), loading: 'lazy' } }) : null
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
      res.appendChild(el('h2', { clase: 'titulo-seccion', texto: t(reservadas.length === 1 ? 'Tu próxima salida' : 'Tus próximas salidas') }));
      reservadas.forEach(function (v) { res.appendChild(el('div', { estilo: { 'margin-top': '10px' } }, [tarjetaViaje(v)])); });
    }
    prox.appendChild(el('h2', { clase: 'titulo-seccion', texto: t('Próximas salidas'), estilo: { 'margin-top': reservadas.length ? '14px' : '6px' } }));
    if (!otras.length) prox.appendChild(el('p', { clase: 'vacio', texto: t('Pronto anunciamos nuevas salidas.') }));
    otras.forEach(function (v) { prox.appendChild(el('div', { estilo: { 'margin-top': '10px' } }, [tarjetaViaje(v)])); });
  }

  function pintarPremios() {
    var d = datos;
    $('rTitulo').textContent = d.nivel.num ? t('Eres {nombre}', { nombre: t(d.nivel.nombre) }) : t('¡Bienvenido a tu pasaporte!');
    var actual = d.nivel.beneficio ? t('Tu beneficio: {b}. ', { b: t(d.nivel.beneficio) }) : '';
    var sig = d.siguienteNivel
      ? tn(d.siguienteNivel.faltan, 'Te falta 1 sello para llegar a {nombre}', 'Te faltan {n} sellos para llegar a {nombre}', { nombre: t(d.siguienteNivel.nombre) }) +
        (d.siguienteNivel.beneficio ? ' (' + t(d.siguienteNivel.beneficio) + ')' : '') + '.'
      : t('Llegaste al nivel más alto. ¡Eres leyenda!');
    $('rFalta').textContent = d.premiosAplican === false ? t('Socio Infinity: tus viajes nacionales son ilimitados.') : actual + sig;
    var aplica = d.premiosAplican !== false;
    mostrar('rPremiosTitulo', aplica); mostrar('rPremios', aplica); mostrar('rInfinity', !aplica);
    var ruta = $('rRuta'); vaciar(ruta);
    d.niveles.forEach(function (n) {
      var clase = n.num < d.nivel.num ? ' paso' : (n.num === d.nivel.num ? ' actual' : '');
      var punto = el('div', { clase: 'ruta-punto', texto: n.num < d.nivel.num ? '' : String(n.num) });
      if (n.num < d.nivel.num) punto.appendChild(svg('M5 12.5l4.5 4.5L19 7.5', '#5018D8', 14));
      ruta.appendChild(el('div', { clase: 'ruta-paso' + clase }, [punto, el('b', { texto: t(n.nombre) }), el('small', { texto: tRango(n.rango) }),
        n.beneficio ? el('small', { clase: 'ruta-beneficio', texto: t('{b} siempre', { b: porcentaje(n.beneficio) }) }) : null]));
    });
    var amigos = d.amigos || 0;
    $('rAmigos').textContent = amigos;
    $('rAmigosTitulo').textContent = t(amigos === 1 ? 'Explorador que trajiste' : 'Exploradores que trajiste');
    var cr = d.referidos && d.referidos.credito;
    $('rAmigosTexto').textContent = cr
      ? (cr.disponible ? t('Tienes ${d} de crédito. Ganas ${p} por cada explorador que traigas.', { d: cr.disponible, p: cr.porReferido })
                       : t('Ganas ${p} de crédito por cada explorador que traigas. Toca para ver cómo.', { p: cr.porReferido }))
      : t(amigos ? '¡Gracias por compartir Explore It! Toca para ver tus referidos.' : 'Invita a tus amigos a viajar. Toca para ver cómo.');
    var lista = $('rPremios'); vaciar(lista);
    d.premios.forEach(function (p) {
      var faltan = p.sellos - (d.viajesPremios != null ? d.viajesPremios : d.viajes);
      var punto = el('div', { clase: 'premio-punto' }, [p.listo ? svg('M5 12.5l4.5 4.5L19 7.5', '#FFFFFF', 15) : svg('M7 11V8a5 5 0 0 1 10 0v3|M5 11h14v10H5z', '#9C8F75', 14)]);
      lista.appendChild(el('div', { clase: 'premio' + (p.listo ? ' listo' : '') }, [punto, el('div', { clase: 'premio-textos' }, [
        el('small', { texto: tn(p.sellos, '{n} SELLO', '{n} SELLOS') }), el('b', { texto: t(p.premio) }),
        el('span', { texto: p.listo ? t('Desbloqueado') : tn(faltan, 'Te falta 1 sello', 'Te faltan {n} sellos') })
      ])]));
    });
  }

  /* ---------- referidos: los exploradores que trajo (pedido de Jordan, 2 dic) ---------- */
  function abrirReferidos() {
    var d = datos, r = d.referidos || { total: d.amigos || 0, viajes: [], beneficios: [] };
    $('refTotal').textContent = r.total;
    $('refTitulo').textContent = t(r.total === 1 ? 'explorador que trajiste' : 'exploradores que trajiste');
    $('refCodigo').textContent = d.id;
    var nombre = String(d.nombre || '').split(/\s+/)[0] || '';
    var texto = t('¡Vente a viajar conmigo con Explore It! Escríbeles al WhatsApp +593 96 080 0480 y diles que vas de parte de {nombre} (código {id}). https://wa.me/593960800480',
      { nombre: nombre, id: d.id });
    $('refInvitar').href = 'https://wa.me/?text=' + encodeURIComponent(texto);
    var lista = $('refBeneficios'); vaciar(lista);
    (r.beneficios || []).forEach(function (b) {
      var faltan = b.exploradores - r.total;
      var punto = el('div', { clase: 'premio-punto' }, [b.listo ? svg('M5 12.5l4.5 4.5L19 7.5', '#FFFFFF', 15) : svg('M7 11V8a5 5 0 0 1 10 0v3|M5 11h14v10H5z', '#9C8F75', 14)]);
      lista.appendChild(el('div', { clase: 'premio' + (b.listo ? ' listo' : '') }, [punto, el('div', { clase: 'premio-textos' }, [
        el('small', { texto: tn(b.exploradores, '{n} EXPLORADOR', '{n} EXPLORADORES') }), el('b', { texto: t(b.beneficio) }),
        el('span', { texto: b.listo ? t('Desbloqueado') : tn(faltan, 'Te falta 1 explorador', 'Te faltan {n} exploradores') })
      ])]));
    });
    var cr = r.credito;
    if (cr) {
      $('refCreditoMonto').textContent = '$' + cr.disponible;
      $('refCreditoTexto').textContent = t('Ganas ${p} por cada explorador que traigas', { p: cr.porReferido }) +
        (cr.usado ? t(' (ya usaste ${u} de ${g}).', { u: cr.usado, g: cr.ganado }) : t('. Se descuenta de tu próxima reserva.'));
    }
    mostrar('refCredito', !!cr);
    mostrar('refBeneficios', !!(r.beneficios || []).length);
    mostrar('refPronto', !cr && !(r.beneficios || []).length && !d.infinity);
    mostrar('refInfinity', !!d.infinity);
    var viajes = $('refViajes'); vaciar(viajes);
    if (!(r.viajes || []).length) viajes.appendChild(el('p', { clase: 'regla', texto: t('Todavía no hay viajes con exploradores. ¡El primero puede ser el próximo!') }));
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
  /** Archivo completo para descargar: la foto en su tamaño original (las HEIC llegan como JPG) o el video tal cual. */
  function urlBajar(it) {
    return it.tipo === 'video'
      ? 'https://drive.usercontent.google.com/download?id=' + encodeURIComponent(it.id) + '&export=download&confirm=t'
      : IMG_DRIVE + encodeURIComponent(it.id) + '=s0';
  }
  var MAX_VIDEO = 1024 * 1024 * 1024;

  var relojAviso = null;
  function aviso(texto, ms) {
    var a = $('aviso'); a.textContent = texto;
    a.classList.toggle('abajo', !$('visor').classList.contains('oculto') || !$('hojaRecuerdo').classList.contains('oculto'));
    mostrar('aviso', false); void a.offsetWidth; mostrar('aviso', true);   // reinicia la animación si ya estaba a la vista
    clearTimeout(relojAviso); relojAviso = setTimeout(function () { mostrar('aviso', false); }, ms || 3500);
  }

  function cargarImagen(archivo) {
    return new Promise(function (ok, mal) {
      var url = URL.createObjectURL(archivo), im = new Image();
      im.onload = function () { im.__url = url; ok(im); };
      im.onerror = function () { URL.revokeObjectURL(url); mal(nuevoError(t('No pude abrir esa foto. Prueba con otra.'))); };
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
      fr.onerror = function () { mal(nuevoError(t('No pude leer el archivo.'))); };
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
          if (pos >= total) throw nuevoError(t('La subida no terminó. Intenta otra vez.'));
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
    if (!/^image\//.test(f.type)) { aviso(t('Elige una foto.')); return; }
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
    var b = $('fotoUsar'); b.disabled = true; b.textContent = t('Subiendo…'); mostrar('fotoError', false);
    $('recorte').toBlob(function (blob) {
      if (!blob) { b.disabled = false; b.textContent = t('Usar esta foto'); return; }
      subirArchivo(blob, 'perfil', '', 'perfil.jpg', function (p) { b.textContent = t('Subiendo… {p} %', { p: Math.round(p * 100) }); })
        .then(function (r) {
          datos.foto = r.foto;
          if (fotoLocal) URL.revokeObjectURL(fotoLocal);
          fotoLocal = URL.createObjectURL(blob);
          pintarAvatar(); cerrarRecorte(); aviso(t('¡Listo! Ya tienes foto en tu pasaporte.'));
        })
        .catch(function (e) { $('fotoError').textContent = e.message || t('No se pudo subir. Intenta otra vez.'); mostrar('fotoError', true); })
        .finally(function () { b.disabled = false; b.textContent = t('Usar esta foto'); });
    }, 'image/jpeg', 0.88);
  });

  /* ---------- recuerdos de cada sello ---------- */
  var rec = null;            // { sello, datos, tab }
  var memoria = {};          // recuerdos ya cargados, por sello
  var cola = [];             // archivos subiendo (siguen aunque se cierre la hoja)
  var subiendo = false;
  var sel = { activo: false, ids: [] };                  // modo «Seleccionar»
  var indice = { album: {}, pos: {}, favs: {}, mias: {}, grupo: {} };
  var CORAZON = 'M12 20.5s-7.6-4.6-9.4-9.2C1.4 8 3.6 4.8 7 4.8c2 0 3.6 1.1 5 3 1.4-1.9 3-3 5-3 3.4 0 5.6 3.2 4.4 6.5-1.8 4.6-9.4 9.2-9.4 9.2z';
  var BAJAR = 'M12 4v11|M7 10l5 5 5-5|M5 20h14';
  var OJO = 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z|M12 9.2a2.8 2.8 0 1 0 0 5.6 2.8 2.8 0 1 0 0-5.6z';
  var VISTO = 'M5 12.5l4.2 4.2L19 7';
  function corazon(lleno, color, tam) { var s = svg(CORAZON, color, tam); s.setAttribute('stroke-width', '2'); if (lleno) s.setAttribute('fill', color); return s; }
  function rellenar(boton, icono, texto) { vaciar(boton); boton.appendChild(icono); boton.appendChild(el('span', { texto: texto })); }

  function abrirRecuerdo(s) {
    rec = { sello: s, datos: memoria[s.clave] || null, tab: 'album' };
    sel.activo = false; sel.ids = []; mostrar('recBarraSel', false); mostrar('recAcciones', false);
    var img = $('recSello'); img.src = s.img; img.alt = t('Sello {nombre}', { nombre: s.nombre }); img.style.transform = 'rotate(' + giro(s.clave) + 'deg)';
    $('recN').textContent = t('SELLO'); $('recNombre').textContent = s.nombre; $('recFecha').textContent = s.fisico ? t('Del pasaporte físico') : fechaBonita(s.fecha);
    $('recCargando').textContent = t('Abriendo tus recuerdos…');
    mostrar('hojaRecuerdo', true); document.body.classList.add('quieto');
    $('hojaRecuerdo').querySelector('.rec-contenido').scrollTop = 0;
    if (rec.datos) { rec.tab = delViaje(rec.datos).length ? 'album' : 'mias'; pintarRecuerdo(); }
    else { pararPelicula(); mostrar('recPelicula', false); vaciar($('recGrid')); $('recNota').textContent = ''; mostrar('recCargando', true); }
    llamar('recuerdos', token, s.clave).then(function (r) {
      r.favs = r.favs || []; r.grupo = r.grupo || [];
      memoria[s.clave] = r;
      if (!rec || rec.sello !== s) return;
      var primeraVez = !rec.datos;
      rec.datos = r;
      if (primeraVez) rec.tab = delViaje(r).length ? 'album' : 'mias';
      pintarRecuerdo();
    }).catch(function (e) {
      if (rec && rec.sello === s && !rec.datos) $('recCargando').textContent = e.message;
    });
  }
  function cerrarRecuerdo() {
    pararPelicula(); mostrar('hojaRecuerdo', false); rec = null; document.body.classList.remove('quieto');
    sel.activo = false; sel.ids = []; mostrar('recBarraSel', false);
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
  $('recTabAlbum').addEventListener('click', function () { if (rec && rec.datos) { rec.tab = 'album'; sel.activo = false; sel.ids = []; pintarRecuerdo(); } });
  $('recTabMias').addEventListener('click', function () { if (rec && rec.datos) { rec.tab = 'mias'; sel.activo = false; sel.ids = []; pintarRecuerdo(); } });

  function pendientesDe(clave) { return cola.filter(function (u) { return u.clave === clave && u.estado !== 'listo'; }); }

  function pintarRecuerdo() {
    var r = rec.datos;
    mostrar('recCargando', false);
    $('recN').textContent = r.n ? t('SELLO N.º {n}', { n: r.n }) : t('SELLO');
    var ultima = r.visitas[r.visitas.length - 1] || {};
    $('recFecha').textContent = (r.visitas.length ? fechaBonita(ultima.fecha) : t('Del pasaporte físico')) + (ultima.guia ? t(' · Guía: {g}', { g: ultima.guia }) : '') +
      (r.visitas.length > 1 ? t(' · {n} visitas', { n: r.visitas.length }) : '');
    pintarGrid();
  }
  /** «Del viaje»: lo del equipo de Explore It y, después, lo que subieron los que fueron en la misma salida. */
  function delViaje(r) { return r.album.concat(r.grupo || []); }
  function pintarPestanas() {
    var r = rec.datos;
    $('recTabAlbum').textContent = t('Del viaje · {n}', { n: delViaje(r).length });
    $('recTabMias').textContent = t('Mías · {n}', { n: r.mias.length + (r.favs || []).length });
    $('recTabAlbum').classList.toggle('activo', rec.tab === 'album');
    $('recTabMias').classList.toggle('activo', rec.tab === 'mias');
  }
  function indexar() {
    indice = { album: {}, pos: {}, favs: {}, mias: {}, grupo: {} };
    var r = rec && rec.datos;
    if (!r) return;
    r.album.forEach(function (x, k) { indice.album[x.id] = x; indice.pos[x.id] = k + 1; });
    // Lo del grupo también se puede guardar con ♥ (menos lo que subió uno mismo, que ya está en «Mías»)
    (r.grupo || []).forEach(function (x) { indice.grupo[x.id] = x; if (!x.yo) indice.album[x.id] = x; });
    (r.favs || []).forEach(function (x) { indice.favs[x.id] = 1; });
    r.mias.forEach(function (x) { indice.mias[x.id] = x; });
  }

  function mosaico(item, lista, i, esMia) {
    var b = el('button', { clase: 'mosaico' + (sel.ids.indexOf(item.id) >= 0 ? ' elegido' : ''),
      attrs: { type: 'button', 'data-id': item.id, 'aria-label': t(item.tipo === 'video' ? 'Ver video' : 'Ver foto') } });
    var src = item.local || (item.tipo === 'video' ? urlImagen(item.id, 360) : urlImagen(item.id, 360));
    if (src) {
      var img = el('img', { attrs: { src: src, alt: '', loading: 'lazy' } });
      img.addEventListener('error', function () { b.classList.add('sin-mini'); img.remove(); });
      b.appendChild(img);
    } else b.classList.add('sin-mini');
    if (item.tipo === 'video') b.appendChild(el('span', { clase: 'icono-video' }, [svg('M8 5.5v13l11-6.5z', '#FFFFFF', 12)]));
    if (indice.favs[item.id]) b.appendChild(el('span', { clase: 'corazon' }, [corazon(true, '#FFFFFF', 13)]));
    b.appendChild(el('span', { clase: 'marca' }, [svg(VISTO, '#FFFFFF', 14)]));
    b.addEventListener('click', function () { if (sel.activo) alternarSel(item.id); else abrirVisor(lista, i, esMia); });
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
      capa.appendChild(el('span', { texto: t('No se subió') }));
      capa.appendChild(el('small', { texto: (u.error || '') + t(' Toca para reintentar.') }));
      return;
    }
    capa.className = 'capa';
    capa.appendChild(el('span', { texto: u.estado === 'espera' ? t('En cola') : (u.estado === 'preparando' ? t('Preparando…') : Math.round(u.avance * 100) + (LANG === 'en' ? '%' : ' %')) }));
    var barra = el('div', { clase: 'barra-avance' }, [el('i', { estilo: { width: Math.round(u.avance * 100) + '%' } })]);
    capa.appendChild(barra);
  }

  function pintarGrid() {
    var grid = $('recGrid'); vaciar(grid);
    var r = rec.datos, nota = $('recNota');
    r.favs = r.favs || []; r.grupo = r.grupo || [];
    var todo = delViaje(r);
    indexar(); pintarPestanas(); pintarPelicula();
    if (sel.activo && rec.tab === 'album' && !todo.length) sel.activo = false;
    grid.classList.toggle('seleccionando', sel.activo);
    mostrar('recAcciones', rec.tab === 'album' ? todo.length > 0 : r.mias.length + r.favs.length > 0);
    pintarBarraSel();
    nota.className = 'rec-nota';
    if (rec.tab === 'album') {
      if (r.album.length && r.grupo.length) grid.appendChild(el('p', { clase: 'rec-seccion', texto: t('Del equipo de Explore It · {n}', { n: r.album.length }) }));
      todo.forEach(function (it, i) {
        if (i === r.album.length) grid.appendChild(el('p', { clase: 'rec-seccion', texto: t('Del grupo · {n}', { n: r.grupo.length }) }));
        grid.appendChild(mosaico(it, todo, i, false));
      });
      nota.textContent = t(r.album.length
        ? (r.grupo.length ? 'Fotos y videos del equipo de Explore It y de los que fueron contigo, solo para los viajeros de esta salida. Dale ♥ a las que te gusten y se guardan en «Mías».'
                          : 'Fotos y videos del equipo de Explore It, solo para los viajeros de esta salida. Dale ♥ a las que te gusten y se guardan en «Mías».')
        : (r.grupo.length ? 'Esto lo subieron los que fueron contigo. Cuando Explore It suba las fotos y videos de esta salida, también van a aparecer aquí.'
                          : 'Cuando Explore It suba las fotos y videos de esta salida, van a aparecer aquí.'));
      return;
    }
    if (r.favs.length) {
      grid.appendChild(el('p', { clase: 'rec-seccion', texto: t('Tus favoritas · {n}', { n: r.favs.length }) }));
      r.favs.forEach(function (it, i) { grid.appendChild(mosaico(it, r.favs, i, false)); });
      if (!sel.activo || r.mias.length) grid.appendChild(el('p', { clase: 'rec-seccion', texto: t('Subidas por ti') }));
    }
    if (!sel.activo) {
      var subir = el('button', { clase: 'subir', attrs: { type: 'button' } }, [svg('M12 5v14|M5 12h14', '#5018D8', 22), el('span', { texto: t('Subir') })]);
      subir.addEventListener('click', function () { $('archivoRecuerdos').click(); });
      grid.appendChild(subir);
      pendientesDe(rec.sello.clave).forEach(function (u) { grid.appendChild(mosaicoSubiendo(u)); });
    }
    var mias = r.mias.slice().reverse();
    mias.forEach(function (it, i) { grid.appendChild(mosaico(it, mias, i, true)); });
    if (pendientesDe(rec.sello.clave).some(function (u) { return u.estado !== 'error'; })) {
      nota.className = 'rec-nota importante';
      nota.textContent = t('Subiendo… no cierres esta página hasta que termine.');
    } else {
      // Desde el 7 dic 2026 lo que suben lo ven también los que fueron en la misma salida (lo del pasaporte físico, no: no hay salida)
      nota.textContent = t(r.visitas.length ? 'Sube tus fotos y videos de este viaje. También los verán los que fueron contigo, en «Del viaje».'
                                            : 'Sube tus fotos y videos de este viaje. Se guardan en Explore It y solo se ven desde tu pasaporte.');
    }
  }

  /* ---------- seleccionar varias: ver, ♥ y descargar ---------- */
  function buscarItem(id) { return indice.album[id] || indice.mias[id] || indice.grupo[id] || null; }
  function elegidos() { return sel.ids.map(buscarItem).filter(Boolean); }
  function alternarSel(id) {
    var k = sel.ids.indexOf(id);
    if (k >= 0) sel.ids.splice(k, 1); else sel.ids.push(id);
    Array.prototype.forEach.call($('recGrid').querySelectorAll('[data-id="' + id + '"]'), function (b) { b.classList.toggle('elegido', k < 0); });
    pintarBarraSel();
  }
  function empezarSeleccion() { sel.activo = true; sel.ids = []; pintarGrid(); }
  function terminarSeleccion() { sel.activo = false; sel.ids = []; if (rec && rec.datos) pintarGrid(); else mostrar('recBarraSel', false); }
  function pintarBarraSel() {
    mostrar('recBarraSel', sel.activo);
    $('recSeleccionar').textContent = t(sel.activo ? 'Cancelar' : 'Seleccionar');
    $('recSelTexto').textContent = !sel.activo ? '' : (sel.ids.length ? tn(sel.ids.length, '1 elegida', '{n} elegidas') : t('Toca las fotos y videos que quieras'));
    if (!sel.activo) return;
    var items = elegidos(), favables = items.filter(function (x) { return indice.album[x.id]; });
    var quitar = favables.length > 0 && favables.every(function (x) { return indice.favs[x.id]; });
    $('selVer').disabled = !items.length; $('selBajar').disabled = !items.length; $('selFav').disabled = !favables.length;
    rellenar($('selVer'), svg(OJO, '#24105E', 17), t('Ver'));
    rellenar($('selFav'), corazon(quitar, '#24105E', 16), t(quitar ? 'Quitar' : 'Favoritas'));
    rellenar($('selBajar'), svg(BAJAR, '#FFFFFF', 17), t('Descargar'));
  }
  $('recSeleccionar').addEventListener('click', function () { if (!rec || !rec.datos) return; if (sel.activo) terminarSeleccion(); else empezarSeleccion(); });
  $('selVer').addEventListener('click', function () { var items = elegidos(); if (items.length) abrirVisor(items, 0, false); });
  $('selFav').addEventListener('click', function () {
    var items = elegidos().filter(function (x) { return indice.album[x.id]; });
    if (!items.length) return;
    cambiarFavs(items, !items.every(function (x) { return indice.favs[x.id]; }));
  });
  $('selBajar').addEventListener('click', function () { var items = elegidos(); if (items.length) descargar(items, true); });

  /** ♥: la foto o video del álbum se guarda en «Mías» (en la hoja «Favoritos»; no se copia ni se borra nada del Drive). */
  function cambiarFavs(items, poner) {
    if (!rec || !rec.datos) return;
    var r = rec.datos, clave = rec.sello.clave;
    var ids = items.map(function (x) { return x.id; }).filter(function (id, k, l) { return l.indexOf(id) === k && indice.album[id] && !indice.favs[id] === poner; });
    if (!ids.length) return;
    var antes = r.favs.slice();
    var poner_ = function (lista) {
      r.favs = lista;
      if (memoria[clave] && memoria[clave] !== r) memoria[clave].favs = lista;
      if (rec && rec.datos === r) { pintarGrid(); if (!$('visor').classList.contains('oculto')) pintarBotonesVisor(); }
    };
    poner_(poner ? ids.slice().reverse().map(function (id) { return indice.album[id]; }).concat(r.favs)
                 : r.favs.filter(function (x) { return ids.indexOf(x.id) < 0; }));
    aviso(poner ? tn(ids.length, 'Guardada en «Mías» ♥', '{n} guardadas en «Mías» ♥') : tn(ids.length, 'Quitada de «Mías»', '{n} quitadas de «Mías»'));
    var lotes = [];
    for (var k = 0; k < ids.length; k += 35) lotes.push(ids.slice(k, k + 35));
    lotes.reduce(function (p, l) { return p.then(function () { return llamar('favorito', token, clave, l, poner); }); }, Promise.resolve())
      .catch(function (e) { poner_(antes); aviso(e.message, 5000); });
  }

  /*
   * ---------- descargar ----------
   * iPhone: todo se baja desde la página y sale con «Compartir › Guardar», así las fotos y los videos quedan en Fotos.
   *   Fotos desde lh3 (=s0: las HEIC llegan como JPG); videos desde la API de Drive con la clave del pasaporte.
   *   Si un video no se puede bajar así (sin señal, muy pesado, Google sin cupo), se abre su descarga directa y queda en Archivos › Descargas.
   * Android y compu: las fotos se bajan desde la página y los videos con la descarga directa del navegador (a Descargas).
   */
  // Clave de navegador del proyecto «Pasaporte Explore It» (Google Cloud, cuenta mktexploreit): solo funciona desde
  // jordanchancaym-web.github.io y solo para la API de Drive; con ella se leen únicamente archivos que ya son públicos con link.
  var CLAVE_DRIVE = 'AIzaSyBHISX_-2UHbmn0aCrtRQql4yskQZnVark';
  var MAX_VIDEO_PAGINA = 400;   // MB: un video más pesado se baja directo (dentro de la página no alcanzaría la memoria del celular)
  var MAX_LOTE_MB = 300, MAX_LOTE = 20;
  function urlVideoApi(it) {
    return 'https://www.googleapis.com/drive/v3/files/' + encodeURIComponent(it.id) + '?alt=media&key=' + CLAVE_DRIVE;
  }
  var bajada = null;
  function esIOS() { return /iP(hone|ad|od)/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1); }
  function esVideoItem(x) { return x.tipo === 'video'; }
  function esVideoArchivo(f) { return /^video\//.test(f.type); }
  function tipoArchivo(it, blob) {
    if (esVideoItem(it)) return /^video\//.test(blob.type) ? blob.type : (it.ext === 'mov' ? 'video/quicktime' : 'video/mp4');
    return /^image\//.test(blob.type) ? blob.type : 'image/jpeg';
  }
  function nombreArchivo(it, tipo) {
    var n = indice.pos[it.id] ? ('000' + indice.pos[it.id]).slice(-4) : (indice.grupo[it.id] && !indice.grupo[it.id].yo ? 'grupo-' : 'mia-') + String(it.id).slice(-6);
    var ext = esVideoItem(it) ? (tipo === 'video/quicktime' ? 'mov' : (it.ext && it.ext !== 'mov' ? it.ext : 'mp4')) : (tipo === 'image/png' ? 'png' : 'jpg');
    return 'ExploreIt-' + (rec ? rec.sello.clave : 'recuerdo') + '-' + n + '.' + ext;
  }
  function pesoMb(it) { return esVideoItem(it) ? (Number(it.mb) || 50) : 5; }
  /** Elige el texto según lo que haya en la lista: solo fotos, solo videos o de los dos. */
  function porTipo(lista, esVideo, n, textos) {
    var nv = lista.filter(esVideo).length;
    var clase = nv === 0 ? 'foto' : (nv === lista.length ? 'video' : 'mixto');
    return tn(n, textos[clase][0], textos[clase][1]);
  }
  function guardarArchivo(blob, nombre) {
    var url = URL.createObjectURL(blob), a = el('a', { attrs: { href: url, download: nombre } });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
  }
  function bajarVideo(it) {
    var a = el('a', { attrs: { href: urlBajar(it), rel: 'noopener noreferrer' } });
    document.body.appendChild(a); a.click(); a.remove();
  }
  /** Trae el archivo entero; con alAvanzar va contando los bytes (para la barra de los videos pesados). */
  function traerArchivo(url, opciones, alAvanzar) {
    return fetch(url, opciones).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      if (!alAvanzar || !r.body || typeof r.body.getReader !== 'function') return r.blob();
      var total = Number(r.headers.get('Content-Length')) || 0, tipo = r.headers.get('Content-Type') || '';
      var lector = r.body.getReader(), partes = [], llevo = 0;
      function leer() {
        return lector.read().then(function (p) {
          if (p.done) return new Blob(partes, { type: tipo });
          partes.push(p.value); llevo += p.value.length; alAvanzar(llevo, total);
          return leer();
        });
      }
      return leer();
    });
  }
  function descargar(items, desdeSeleccion) {
    if (!items.length || bajada) return;
    var compartir = esIOS() && typeof navigator.share === 'function' && typeof navigator.canShare === 'function' && typeof File === 'function';
    var fotos = items.filter(function (x) { return !esVideoItem(x); }), videos = items.filter(esVideoItem);
    // En el iPhone los videos también se bajan desde la página para guardarlos en Fotos; en lo demás, con la descarga directa
    var enPagina = compartir && CLAVE_DRIVE ? videos.filter(function (v) { return !(Number(v.mb) > MAX_VIDEO_PAGINA); }) : [];
    var directos = videos.filter(function (v) { return enPagina.indexOf(v) < 0; });
    if (!fotos.length && !enPagina.length && directos.length === 1) {   // un solo video directo: con este mismo toque
      bajarVideo(directos[0]);
      aviso(t(esIOS() ? 'Tu video se está descargando: queda en Archivos › Descargas.' : 'Tu video se está descargando.'), 5000);
      return;
    }
    bajada = { items: fotos.concat(enPagina), i: 0, hechos: 0, fallidos: 0, lote: [], mb: 0, compartir: compartir, seleccion: !!desdeSeleccion,
               videos: directos, vi: 0, fase: 'bajar', enCelular: 0 };
    mostrar('bajGuardar', false); mostrar('bajando', true);
    siguienteBajada();
  }
  function pintarBajada(titulo, texto, avance) {
    $('bajTitulo').textContent = titulo;
    $('bajTexto').textContent = texto;
    $('bajBarra').style.width = Math.round(Math.max(0, Math.min(1, avance)) * 100) + '%';
  }
  function siguienteBajada() {
    var b = bajada;
    if (!b) return;
    if (b.i >= b.items.length) {
      if (b.lote.length) pedirGuardar();
      else if (b.vi < b.videos.length) pedirVideo();
      else terminarBajada();
      return;
    }
    var it = b.items[b.i], video = esVideoItem(it);
    if (b.compartir && b.lote.length && (b.lote.length >= MAX_LOTE || b.mb + pesoMb(it) > MAX_LOTE_MB)) { pedirGuardar(); return; }
    b.fase = 'bajar';
    var titulo = porTipo(b.items, esVideoItem, b.items.length, {
      foto: ['Descargando 1 foto…', 'Descargando {n} fotos…'],
      video: ['Descargando 1 video…', 'Descargando {n} videos…'],
      mixto: ['Descargando 1 archivo…', 'Descargando {n} archivos…'] });
    var cuenta = t('{i} de {n}', { i: b.i + 1, n: b.items.length });
    pintarBajada(titulo, cuenta, b.i / b.items.length);
    var avanzar = !video ? null : function (llevo, total) {
      if (bajada !== b) return;
      var todo = total || pesoMb(it) * 1048576;
      pintarBajada(titulo, cuenta + ' · ' + t('{a} de {b} MB', { a: Math.round(llevo / 1048576), b: Math.max(1, Math.round(todo / 1048576)) }),
        (b.i + Math.min(1, llevo / todo)) / b.items.length);
    };
    var url = video ? urlVideoApi(it) : urlBajar(it);
    // La clave solo acepta pedidos que digan que vienen de la página: se manda el origen (nunca el link con el token)
    traerArchivo(url, { credentials: 'omit', referrerPolicy: video ? 'origin' : 'no-referrer' }, avanzar)
      .then(function (blob) {
        if (bajada !== b) return;
        if (!blob.size || (video ? /^(text|application\/json)/.test(blob.type) : !/^image\//.test(blob.type))) throw new Error('no es el archivo');
        var tipo = tipoArchivo(it, blob), nombre = nombreArchivo(it, tipo);
        if (b.compartir) { b.lote.push(new File([blob], nombre, { type: tipo })); b.mb += blob.size / 1048576; }
        else guardarArchivo(blob, nombre);
        b.hechos++;
      })
      .catch(function () {
        if (bajada !== b) return;
        if (video) b.videos.push(it);                    // el video no se pudo bajar aquí: va con la descarga directa
        else b.fallidos++;
      })
      .then(function () { if (bajada !== b) return; b.i++; siguienteBajada(); });
  }
  function pedirGuardar() {
    var b = bajada;
    if (!navigator.canShare({ files: b.lote })) {        // iPhone viejo: se descargan una por una
      b.lote.forEach(function (f) { guardarArchivo(f, f.name); });
      b.lote = []; b.mb = 0; b.compartir = false; siguienteBajada(); return;
    }
    var quedan = b.items.slice(b.i);
    b.fase = 'guardar';
    pintarBajada(t('Listo para guardar'), t('Toca el botón y elige «Guardar» para que queden en tus fotos.') +
      (quedan.length ? porTipo(quedan, esVideoItem, quedan.length, {
        foto: [' Luego sigue 1 foto más.', ' Luego siguen {n} fotos más.'],
        video: [' Luego sigue 1 video más.', ' Luego siguen {n} videos más.'],
        mixto: [' Luego sigue 1 archivo más.', ' Luego siguen {n} archivos más.'] }) : '') +
      (b.videos.length ? tn(b.videos.length, ' Después, el video.', ' Después, los {n} videos.') : ''), b.i / Math.max(1, b.items.length));
    $('bajGuardar').textContent = porTipo(b.lote, esVideoArchivo, b.lote.length, {
      foto: ['Guardar 1 foto en tu celular', 'Guardar {n} fotos en tu celular'],
      video: ['Guardar 1 video en tu celular', 'Guardar {n} videos en tu celular'],
      mixto: ['Guardar 1 archivo en tu celular', 'Guardar {n} archivos en tu celular'] });
    mostrar('bajGuardar', true);
  }
  function pedirVideo() {
    var b = bajada, it = b.videos[b.vi];
    b.fase = 'video';
    if (!esIOS()) {                                       // compu y Android: van todos solos, uno tras otro
      bajarVideo(it); b.vi++; b.hechos++;
      pintarBajada(tn(b.videos.length, 'Descargando 1 video…', 'Descargando {n} videos…'), t('{i} de {n}', { i: b.vi, n: b.videos.length }), b.vi / b.videos.length);
      setTimeout(function () { if (bajada === b) siguienteBajada(); }, 1200);
      return;
    }
    pintarBajada(tn(b.videos.length - b.vi, 'Falta 1 video', 'Faltan {n} videos'),
      t('Los videos se descargan uno por uno y quedan en Archivos › Descargas. Desde ahí: Compartir › Guardar video.'), b.vi / b.videos.length);
    $('bajGuardar').textContent = t('Descargar video {i} de {n} · {mb} MB', { i: b.vi + 1, n: b.videos.length, mb: it.mb || '?' });
    mostrar('bajGuardar', true);
  }
  $('bajGuardar').addEventListener('click', function () {
    var b = bajada, boton = this;
    if (!b) return;
    if (b.fase === 'video') {
      bajarVideo(b.videos[b.vi]); b.vi++; b.hechos++;
      mostrar('bajGuardar', false);
      setTimeout(function () { if (bajada === b) siguienteBajada(); }, 900);
      return;
    }
    if (b.fase !== 'guardar' || !b.lote.length) return;
    boton.disabled = true;
    navigator.share({ files: b.lote }).then(function () {
      if (bajada !== b) return;
      b.enCelular += b.lote.length;
      b.lote = []; b.mb = 0; mostrar('bajGuardar', false); siguienteBajada();
    }).catch(function (e) {
      if (e && e.name === 'AbortError') return;          // cerró el menú sin guardar: puede volver a tocar
      if (bajada !== b) return;
      b.lote.forEach(function (f) { guardarArchivo(f, f.name); });
      b.lote = []; b.mb = 0; mostrar('bajGuardar', false); siguienteBajada();
    }).finally(function () { boton.disabled = false; });
  });
  $('bajCancelar').addEventListener('click', function () {
    var b = bajada;
    bajada = null; mostrar('bajando', false);
    if (b && b.alCancelar) b.alCancelar();
  });
  function terminarBajada() {
    var b = bajada;
    bajada = null; mostrar('bajando', false);
    if (!b) return;
    if (b.fallidos) aviso(tn(b.fallidos, 'No se pudo descargar 1 foto. Intenta otra vez.', 'No se pudieron descargar {n} fotos. Intenta otra vez.'), 5000);
    else if (b.enCelular) aviso(b.videos.length
      ? tn(b.videos.length, '¡Listo! Ya está en tu celular, y 1 video quedó en Archivos › Descargas.', '¡Listo! Ya está en tu celular, y {n} videos quedaron en Archivos › Descargas.')
      : tn(b.enCelular, '¡Listo! Ya está en tu celular.', '¡Listo! Ya están en tu celular.'), 5000);
    else aviso(tn(b.hechos, '¡Listo! Se descargó 1 archivo.', '¡Listo! Se descargaron {n} archivos.'));
    if (b.seleccion && !b.fallidos && sel.activo) terminarSeleccion();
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
    if (grandes) aviso(tn(grandes, 'Un video pesa más de 1 GB: recórtalo y vuelve a subirlo.', '{n} videos pesan más de 1 GB: recórtalos y vuelve a subirlos.'), 5000);
    rec.tab = 'mias'; sel.activo = false; sel.ids = []; pintarRecuerdo(); procesarCola();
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
      u.estado = 'error'; u.error = (e && e.message) || t('Se cortó la subida.');
    }).finally(function () {
      subiendo = false;
      if (rec && rec.sello.clave === u.clave && rec.datos) pintarRecuerdo();
      var quedan = cola.filter(function (x) { return x.estado === 'espera'; }).length;
      if (!quedan && !cola.some(function (x) { return x.estado === 'error'; }) && cola.length) aviso(t('¡Listo! Tus recuerdos ya están en tu pasaporte.'));
      if (!quedan) cola = cola.filter(function (x) { return x.estado !== 'listo'; });
      procesarCola();
    });
  }
  window.addEventListener('beforeunload', function (e) {
    if (cola.some(function (u) { return u.estado === 'espera' || u.estado === 'preparando' || u.estado === 'subiendo'; })) {
      e.preventDefault(); e.returnValue = '';
    }
  });

  /*
   * ---------- «Recuerdo»: un video armado con fotos y videos del viaje ----------
   * Del viaje: hasta 14 fotos y videos repartidos por todo el álbum (y lo que subió el grupo), en orden.
   * Mías: sus ♥ y lo que subió. Fotos con zoom suave y videos sin sonido (hasta 6 s), con fundido entre uno y otro.
   * Se dibuja en un canvas. «Descargar video» graba lo mismo en vertical (720×1280), con el título y el logo, sin música.
   */
  var PELI = { FOTO: 3.2, VIDEO: 6, FUNDIDO: 0.8, ESPERA: 6, CIERRE: 2.6, TITULO: 3, MAX_ALBUM: 14, MAX_MIAS: 20 };
  var MUSICA_RECUERDO = '';   // música con licencia para cuando se ve en el pasaporte (p. ej. 'musica/recuerdo.mp3'); vacío = sin música
  function espaciados(lista, n) {
    if (lista.length <= n) return lista.slice();
    var out = [];
    for (var k = 0; k < n; k++) out.push(lista[Math.floor((k + 0.5) * lista.length / n)]);
    return out;
  }
  /** En el orden del álbum y empezando con una foto, que es la portada. */
  function enOrden(elegidos, base) {
    var pos = {};
    base.forEach(function (x, k) { if (pos[x.id] === undefined) pos[x.id] = k; });
    var l = elegidos.slice().sort(function (a, b) { return pos[a.id] - pos[b.id]; });
    for (var k = 0; k < l.length; k++) if (l[k].tipo !== 'video') { if (k) l.unshift(l.splice(k, 1)[0]); break; }
    return l;
  }
  function itemsPelicula() {
    var r = rec.datos, vistos = {};
    if (rec.tab === 'mias') {
      var propias = (r.favs || []).concat(r.mias.slice().reverse()).filter(function (x) {
        if (vistos[x.id]) return false;
        vistos[x.id] = 1;
        return x.tipo !== 'video' || !(Number(x.mb) > 300);
      });
      return enOrden(espaciados(propias, PELI.MAX_MIAS), propias);
    }
    var todo = r.album.concat(r.grupo || []);
    var fotos = todo.filter(function (x) { return x.tipo !== 'video'; });
    // Videos: sin los clips de las Live Photos (pesan menos de 4 MB) ni los muy pesados
    var videos = todo.filter(function (x) { return x.tipo === 'video' && Number(x.mb) >= 4 && Number(x.mb) <= 80; });
    var nv = Math.min(videos.length, Math.round(PELI.MAX_ALBUM * 0.3)), nf = Math.min(fotos.length, PELI.MAX_ALBUM - nv);
    return enOrden(espaciados(fotos, nf).concat(espaciados(videos, nv)), todo);
  }
  function mesDelRecuerdo() {
    var r = rec.datos, ultima = r.visitas[r.visitas.length - 1] || {}, p = partes(String(ultima.fecha || '').split(' al ')[0]);
    return p ? (LANG === 'en' ? MESES_EN : MESES_ES_LARGOS)[p.m - 1] + ' ' + p.a : '';
  }

  /**
   * El motor: dibuja la lista en el canvas, uno tras otro con fundido. Los <video> van en una cajita escondida de la página
   * (el iPhone no avanza un video que no está en la página). op: { repetir, titulos: {etiqueta, titulo, mes}, cierre, alAvanzar, alTerminar }
   */
  function crearMotor(items, lienzo, op) {
    var ctx = lienzo.getContext('2d'), caja = $('peliCaja');
    var m = { medios: [], i: 0, inicio: 0, primero: 0, raf: 0, vivo: false, vuelta: 0, cierre: 0, logo: null };
    if (op.cierre) { m.logo = new Image(); m.logo.src = 'logo.png'; }
    function medio(k) {
      if (k < 0 || k >= items.length) return null;
      if (m.medios[k]) return m.medios[k];
      var it = items[k], x = { it: it, k: k, listo: false, falla: false, dur: it.tipo === 'video' ? PELI.VIDEO : PELI.FOTO, desde: performance.now() };
      if (it.tipo === 'video') {
        var v = document.createElement('video');
        v.muted = true; v.defaultMuted = true; v.playsInline = true;
        v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
        v.crossOrigin = 'anonymous'; v.preload = 'auto';
        v.addEventListener('loadeddata', function () {
          x.listo = true;
          if (isFinite(v.duration) && v.duration > 0.6) x.dur = Math.min(PELI.VIDEO, v.duration - 0.15);
        });
        v.addEventListener('error', function () { x.falla = true; });
        // El iPhone no carga un video hasta que se le da play: se le da play mudo y se pausa apenas arranca, hasta su turno
        v.addEventListener('playing', function () { if (!x.enUso) v.pause(); });
        v.src = urlVideoApi(it);
        caja.appendChild(v);
        x.el = v;
        var p0 = v.play(); if (p0 && p0.catch) p0.catch(function () { /* sin autoplay: se espera a loadeddata */ });
      } else {
        var im = new Image();
        im.crossOrigin = 'anonymous';               // lh3 responde con ACAO *: así el canvas se puede grabar
        im.onload = function () { x.listo = true; };
        im.onerror = function () { x.falla = true; };
        im.src = it.local || urlImagen(it.id, lienzo.width > 900 || lienzo.height > 900 ? 1600 : 1080);
        x.el = im;
      }
      m.medios[k] = x;
      return x;
    }
    function soltar(k) {
      var x = m.medios[k];
      if (!x) return;
      if (x.el.tagName === 'VIDEO') { x.el.pause(); x.el.removeAttribute('src'); try { x.el.load(); } catch (e) { /* nada */ } x.el.remove(); }
      m.medios[k] = null;
    }
    function arrancar(x) {
      if (x.el.tagName !== 'VIDEO') return;
      x.enUso = true;
      try { if (x.el.currentTime > 0.05) x.el.currentTime = 0; } catch (e) { /* nada */ }
      var p = x.el.play(); if (p && p.catch) p.catch(function () { /* sin autoplay: se ve el primer cuadro */ });
    }
    function siguiente(k) {
      for (var j = k + 1; j < items.length; j++) if (!(m.medios[j] && m.medios[j].falla)) return j;
      if (!op.repetir) return -1;
      for (j = 0; j <= k; j++) if (!(m.medios[j] && m.medios[j].falla)) return j;
      return -1;
    }
    function dibujar(x, alfa, avance) {
      var el = x.el, w = lienzo.width, h = lienzo.height;
      var ew = el.videoWidth || el.naturalWidth, eh = el.videoHeight || el.naturalHeight;
      if (!ew || !eh) return;
      var foto = x.it.tipo !== 'video', k = x.k;
      var zoom = foto ? (k % 2 ? 1.16 - 0.12 * avance : 1.04 + 0.12 * avance) : 1 + 0.04 * avance;
      var esc = Math.max(w / ew, h / eh) * zoom, dw = ew * esc, dh = eh * esc;
      var holgura = (dw - w) / 2, direccion = (k % 3) - 1;
      var dx = (w - dw) / 2 + direccion * holgura * 0.8 * (avance - 0.5) * 2 * (foto ? 1 : 0);
      ctx.globalAlpha = alfa;
      ctx.drawImage(el, dx, (h - dh) / 2, dw, dh);
      ctx.globalAlpha = 1;
    }
    function texto(s, x, y, tam, peso, color, espacio) {
      ctx.font = peso + ' ' + tam + 'px Poppins, system-ui, sans-serif';
      ctx.fillStyle = color;
      if (espacio && 'letterSpacing' in ctx) ctx.letterSpacing = espacio + 'px';
      ctx.fillText(s, x, y);
      if ('letterSpacing' in ctx) ctx.letterSpacing = '0px';
    }
    function dibujarTitulos(alfa) {
      var w = lienzo.width, h = lienzo.height, T = op.titulos;
      ctx.globalAlpha = alfa;
      var g = ctx.createLinearGradient(0, h * 0.55, 0, h);
      g.addColorStop(0, 'rgba(20, 10, 50, 0)'); g.addColorStop(1, 'rgba(20, 10, 50, .85)');
      ctx.fillStyle = g; ctx.fillRect(0, h * 0.55, w, h * 0.45);
      var x = w * 0.08, u = w / 720;
      texto(T.etiqueta, x, h - 230 * u, 22 * u, 600, '#E4D9FF', 5 * u);
      // El título, partido en 2 líneas si no cabe
      ctx.font = '700 ' + Math.round(54 * u) + 'px Poppins, system-ui, sans-serif';
      var palabras = T.titulo.split(' '), l1 = '', l2 = '';
      palabras.forEach(function (p) { if (!l2 && ctx.measureText((l1 + ' ' + p).trim()).width <= w * 0.84) l1 = (l1 + ' ' + p).trim(); else l2 = (l2 + ' ' + p).trim(); });
      texto(l1, x, h - (l2 ? 168 : 120) * u, Math.round(54 * u), 700, '#FFFFFF');
      if (l2) texto(l2, x, h - 104 * u, Math.round(54 * u), 700, '#FFFFFF');
      texto(T.mes, x, h - 60 * u, 26 * u, 500, '#E4D9FF');
      ctx.globalAlpha = 1;
    }
    function dibujarCierre(alfa) {
      var w = lienzo.width, h = lienzo.height;
      ctx.globalAlpha = alfa;
      var g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, '#24105E'); g.addColorStop(1, '#5018D8');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      if (m.logo && m.logo.naturalWidth) {
        var lw = w * 0.5, lh = lw * m.logo.naturalHeight / m.logo.naturalWidth;
        ctx.drawImage(m.logo, (w - lw) / 2, h * 0.42 - lh / 2, lw, lh);
      }
      ctx.textAlign = 'center';
      texto('PASAPORTE EXPLORE IT', w / 2, h * 0.42 + w * 0.2, Math.round(w * 0.03), 600, '#E4D9FF', w * 0.006);
      ctx.textAlign = 'left';
      ctx.globalAlpha = 1;
    }
    function terminar() {
      m.vivo = false; cancelAnimationFrame(m.raf);
      if (op.alTerminar) op.alTerminar();
    }
    function cuadro() {
      if (!m.vivo) return;
      m.raf = requestAnimationFrame(cuadro);
      var ahora = performance.now(), w = lienzo.width, h = lienzo.height;
      if (m.cierre) {                                   // tarjeta final con el logo
        var c = (ahora - m.cierre) / 1000;
        dibujarCierre(Math.min(1, c / 0.6));
        if (op.alAvanzar) op.alAvanzar(items.length - 1, items.length, 1, c / PELI.CIERRE);
        if (c >= PELI.CIERRE) terminar();
        return;
      }
      var x = medio(m.i);
      if (!x) { terminar(); return; }
      if (!m.inicio) {
        if (x.falla || (!x.listo && ahora - x.desde > PELI.ESPERA * 1000)) {   // el primero no carga: el que sigue
          x.falla = true; var s0 = siguiente(m.i);
          if (s0 < 0 || s0 === m.i) { terminar(); return; }
          m.i = s0; return;
        }
        if (!x.listo) return;
        m.inicio = ahora; m.primero = m.i; arrancar(x);
      }
      var s1 = siguiente(m.i), s2 = s1 >= 0 ? siguiente(s1) : -1;   // los dos que siguen se van cargando
      if (s1 >= 0 && s1 !== m.i) medio(s1);
      if (s2 >= 0 && s2 !== m.i) medio(s2);
      var tt = (ahora - m.inicio) / 1000, dur = x.dur;
      ctx.fillStyle = '#1C1240'; ctx.fillRect(0, 0, w, h);
      dibujar(x, 1, Math.min(1, tt / (dur + PELI.FUNDIDO)));
      var sig = siguiente(m.i);
      if (sig === m.i) {                                // uno solo, repitiéndose: vuelve a empezar
        if (tt >= dur) {
          m.inicio = ahora; m.vuelta++;
          if (x.el.tagName === 'VIDEO') arrancar(x);
        }
      } else if (tt >= dur - PELI.FUNDIDO) {
        if (sig < 0 || (sig <= m.i && !op.repetir)) {
          if (tt >= dur) { if (op.cierre) m.cierre = ahora; else { terminar(); return; } }
        } else {
          var y = medio(sig);
          if (y.falla || (!y.listo && tt > dur && ahora - y.desde > PELI.ESPERA * 1000)) y.falla = true;
          else if (y.listo) {
            if (!y.empezo) { y.empezo = ahora; arrancar(y); }
            var a = Math.min(1, (ahora - y.empezo) / 1000 / PELI.FUNDIDO);
            dibujar(y, a, Math.min(1, (ahora - y.empezo) / 1000 / (y.dur + PELI.FUNDIDO)));
            if (a >= 1) {
              var antes = m.i;
              m.i = sig; m.inicio = y.empezo; y.empezo = 0;
              if (sig <= antes) m.vuelta++;
              if (items.length > 3 || x.it.tipo === 'video') soltar(antes);
            }
          }
        }
      }
      if (op.titulos && m.vuelta === 0 && m.i === m.primero) dibujarTitulos(Math.max(0, Math.min(1, (PELI.TITULO - tt) / 0.6)));
      if (!m.empezo) { m.empezo = true; if (op.alEmpezar) op.alEmpezar(); }
      if (op.alAvanzar) op.alAvanzar(m.i, items.length, Math.min(1, tt / Math.max(0.1, dur)), 0);
    }
    return {
      empezar: function () { m.vivo = true; m.raf = requestAnimationFrame(cuadro); },
      parar: function () {
        m.vivo = false; cancelAnimationFrame(m.raf);
        for (var k = 0; k < m.medios.length; k++) soltar(k);
      },
      duracion: function () {
        return items.reduce(function (s, it) { return s + (it.tipo === 'video' ? PELI.VIDEO : PELI.FOTO) - PELI.FUNDIDO; }, PELI.FUNDIDO) + (op.cierre ? PELI.CIERRE : 0);
      }
    };
  }

  var peli = { motor: null, clave: '', items: [], musica: null, barras: -1 };
  function pintarPelicula() {
    if (!rec || !rec.datos) return;
    var items = itemsPelicula(), mias = rec.tab === 'mias';
    var clave = rec.tab + '|' + items.map(function (x) { return x.id; }).join(',');
    if (peli.clave === clave) return;                   // ya está así (si se está viendo, sigue)
    pararPelicula();
    peli.clave = clave; peli.items = items;
    $('recPelicula').classList.toggle('vacia', !items.length);
    var cont = $('recDiapos');
    vaciar(cont);
    mostrar('recPelicula', items.length > 0 || mias);
    $('recPelicula').classList.remove('corriendo');
    $('recPelEtiqueta').textContent = t(mias ? 'TU RECUERDO' : 'RECUERDO');
    $('recPelTitulo').textContent = rec.datos.nombre;
    $('recPelMes').textContent = mesDelRecuerdo();
    mostrar('recPelVacia', !items.length);
    mostrar('recPlay', items.length > 0); mostrar('recPausa', false); mostrar('recBarras', false);
    mostrar('recBajarPeli', items.length > 1);
    if (items.length) cont.appendChild(el('img', { clase: 'inicio', attrs: { src: items[0].local || urlImagen(items[0].id, 1080), alt: '', crossorigin: 'anonymous' } }));
  }
  function pararPelicula() {
    if (peli.motor) { peli.motor.parar(); peli.motor = null; }
    if (peli.musica) peli.musica.pause();
    peli.clave = '';
  }
  function pintarBarras(n) {
    var b = $('recBarras'); vaciar(b); peli.barras = -1;
    for (var k = 0; k < n; k++) b.appendChild(el('i', {}, [el('b')]));
  }
  function moverBarras(i, n, frac) {
    var hijos = $('recBarras').children;
    if (peli.barras !== i) {
      for (var k = 0; k < hijos.length; k++) hijos[k].firstChild.style.width = k < i ? '100%' : '0';
      peli.barras = i;
    }
    if (hijos[i]) hijos[i].firstChild.style.width = Math.round(frac * 100) + '%';
  }
  $('recPlay').addEventListener('click', function () {
    if (!rec || !peli.items.length) return;
    var clave = peli.clave;
    pararPelicula(); peli.clave = clave;
    var cont = $('recDiapos'), lienzo = document.createElement('canvas');
    var dpr = Math.min(2, window.devicePixelRatio || 1);
    lienzo.width = Math.round(cont.clientWidth * dpr); lienzo.height = Math.round(cont.clientHeight * dpr);
    cont.appendChild(lienzo);                           // encima de la portada: se ve apenas carga lo primero
    pintarBarras(peli.items.length);
    peli.motor = crearMotor(peli.items, lienzo, { repetir: true, alAvanzar: moverBarras });
    peli.motor.empezar();
    if (MUSICA_RECUERDO) {
      peli.musica = peli.musica || new Audio(MUSICA_RECUERDO);
      peli.musica.loop = true; peli.musica.currentTime = 0;
      var p = peli.musica.play(); if (p && p.catch) p.catch(function () { /* sin música */ });
    }
    $('recPelicula').classList.add('corriendo');
    mostrar('recPlay', false); mostrar('recPausa', true); mostrar('recBarras', true);
  });
  $('recPausa').addEventListener('click', function () { pararPelicula(); pintarPelicula(); });

  /** «Descargar video»: graba el recuerdo en vertical (sin música) y lo guarda en el celular. */
  $('recBajarPeli').addEventListener('click', function () {
    if (!rec || !rec.datos || bajada || peli.items.length < 2) return;
    var puede = typeof MediaRecorder === 'function' && typeof HTMLCanvasElement.prototype.captureStream === 'function';
    var tipo = !puede ? '' : ['video/mp4;codecs=avc1.42E01E', 'video/mp4;codecs=avc1', 'video/mp4', 'video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']
      .filter(function (x) { try { return MediaRecorder.isTypeSupported(x); } catch (e) { return false; } })[0];
    if (!tipo) { aviso(t('Tu navegador no puede armar el video. Prueba con Safari o Chrome actualizados.'), 5000); return; }
    pararPelicula(); pintarPelicula();
    var items = peli.items, clave = rec.sello.clave, mias = rec.tab === 'mias';
    var lienzo = el('canvas', { clase: 'vista' }); lienzo.width = 720; lienzo.height = 1280;
    var caja = $('bajando').querySelector('.bajando-caja');
    caja.insertBefore(lienzo, caja.firstChild);         // se ve chiquito mientras se arma (y así el iPhone lo graba bien)
    var trozos = [], grab, motor, cancelado = false, ext = /mp4/.test(tipo) ? 'mp4' : 'webm';
    var b = { items: [], i: 0, hechos: 0, fallidos: 0, lote: [], mb: 0, compartir: false, seleccion: false, videos: [], vi: 0, fase: 'grabando', enCelular: 0 };
    var limpiar = function () { if (motor) motor.parar(); lienzo.remove(); };
    b.alCancelar = function () { cancelado = true; try { if (grab && grab.state !== 'inactive') grab.stop(); } catch (e) { /* nada */ } limpiar(); };
    bajada = b;
    mostrar('bajGuardar', false); mostrar('bajando', true);
    var total = 0, desde = 0;
    var fallo = function () { limpiar(); if (bajada !== b) return; bajada = null; mostrar('bajando', false); aviso(t('No se pudo armar el video. Intenta otra vez.'), 5000); };
    motor = crearMotor(items, lienzo, {
      repetir: false, cierre: true,
      titulos: { etiqueta: t(mias ? 'TU RECUERDO' : 'RECUERDO'), titulo: rec.datos.nombre, mes: mesDelRecuerdo() },
      alEmpezar: function () {                          // se graba desde el primer cuadro con foto (sin negro al inicio)
        if (bajada !== b) return;
        desde = performance.now();
        try { grab.start(1000); } catch (e) { fallo(); }
      },
      alAvanzar: function (i, n, frac, cierre) {
        if (bajada !== b || !desde) return;
        var s = (performance.now() - desde) / 1000;
        var hecho = cierre ? Math.min(1, (total - PELI.CIERRE + cierre * PELI.CIERRE) / total) : Math.min(s, total - PELI.CIERRE) / total;
        pintarBajada(t('Armando tu video…'), t('Déjalo en esta pantalla hasta que termine · {a} de {b} s', { a: Math.round(hecho * total), b: Math.round(total) }), hecho);
      },
      alTerminar: function () {
        if (grab.state === 'inactive') { fallo(); return; }   // no se pudo ver ni una foto
        try { grab.stop(); } catch (e) { fallo(); }
      }
    });
    total = motor.duracion();
    pintarBajada(t('Armando tu video…'), t('Déjalo en esta pantalla hasta que termine · {a} de {b} s', { a: 0, b: Math.round(total) }), 0);
    try {
      grab = new MediaRecorder(lienzo.captureStream(30), { mimeType: tipo, videoBitsPerSecond: 5000000 });
    } catch (e) { bajada = null; limpiar(); mostrar('bajando', false); aviso(t('No se pudo armar el video. Intenta otra vez.'), 5000); return; }
    grab.ondataavailable = function (e) { if (e.data && e.data.size) trozos.push(e.data); };
    grab.onstop = function () {
      limpiar();
      if (cancelado || bajada !== b) return;
      var blob = new Blob(trozos, { type: tipo.split(';')[0] });
      if (blob.size < 50000) { bajada = null; mostrar('bajando', false); aviso(t('No se pudo armar el video. Intenta otra vez.'), 5000); return; }
      var nombre = 'ExploreIt-' + clave + '-recuerdo.' + ext;
      var compartir = esIOS() && typeof navigator.share === 'function' && typeof navigator.canShare === 'function';
      var archivo = new File([blob], nombre, { type: blob.type });
      if (compartir && navigator.canShare({ files: [archivo] })) {
        b.compartir = true; b.lote = [archivo]; b.mb = blob.size / 1048576; b.hechos = 1;
        pedirGuardar();
        pintarBajada(t('Tu video está listo'), t('Toca el botón y elige «Guardar video» para que quede en tus fotos.'), 1);
      } else {
        guardarArchivo(blob, nombre);
        bajada = null; mostrar('bajando', false);
        aviso(t('¡Listo! Se descargó tu video.'), 5000);
      }
    };
    motor.empezar();
  });

  /* ---------- visor a pantalla completa ---------- */
  var visor = { lista: [], i: 0, mias: false, toque: null };
  function abrirVisor(lista, i, esMia) {
    visor.lista = lista; visor.i = i; visor.mias = esMia;
    if (peli.motor) { pararPelicula(); pintarPelicula(); }   // el recuerdo no sigue corriendo detrás
    mostrar('visor', true); pintarVisor();
  }
  function cerrarVisor() { vaciar($('visorMedio')); mostrar('visor', false); }
  function pintarVisor() {
    var it = visor.lista[visor.i], medio = $('visorMedio');
    vaciar(medio);
    if (!it) { cerrarVisor(); return; }
    if (it.tipo === 'video') {
      medio.appendChild(el('iframe', { attrs: { src: urlVideo(it.id), title: t('Video'), allow: 'autoplay; fullscreen; picture-in-picture', allowfullscreen: '', referrerpolicy: 'no-referrer' } }));
    } else {
      var img = el('img', { attrs: { src: it.local || urlImagen(it.id, 2048), alt: t('Foto') } });
      img.addEventListener('error', function () { if (it.local && img.src !== urlImagen(it.id, 2048)) img.src = urlImagen(it.id, 2048); });
      medio.appendChild(img);
    }
    var de = indice.grupo[it.id];
    $('visorCuenta').textContent = t('{i} de {n}', { i: visor.i + 1, n: visor.lista.length }) +
      (de ? ' · ' + (de.yo ? t('Subida por ti') : t('Subida por {nombre}', { nombre: de.por || t('alguien del grupo') })) : '');
    $('visorBorrar').classList.toggle('oculto-suave', !visor.mias);
    mostrar('visorAnt', visor.i > 0); mostrar('visorSig', visor.i < visor.lista.length - 1);
    pintarBotonesVisor();
  }
  /** ♥ (solo fotos y videos del álbum), Descargar y, si está seleccionando, Elegir. Sin volver a cargar la foto o el video. */
  function pintarBotonesVisor() {
    var it = visor.lista[visor.i];
    if (!it) return;
    var delAlbum = !!(rec && indice.album[it.id]), fav = !!indice.favs[it.id], elegida = sel.ids.indexOf(it.id) >= 0;
    mostrar('visorFav', delAlbum);
    if (delAlbum) { rellenar($('visorFav'), corazon(fav, fav ? '#24105E' : '#FFFFFF', 16), t('Favorita')); $('visorFav').classList.toggle('activo', fav); }
    rellenar($('visorBajar'), svg(BAJAR, '#FFFFFF', 16), t('Descargar'));
    mostrar('visorElegir', sel.activo);
    if (sel.activo) { rellenar($('visorElegir'), svg(VISTO, elegida ? '#24105E' : '#FFFFFF', 16), t(elegida ? 'Elegida' : 'Elegir')); $('visorElegir').classList.toggle('activo', elegida); }
  }
  $('visorFav').addEventListener('click', function () { var it = visor.lista[visor.i]; if (it && rec) cambiarFavs([it], !indice.favs[it.id]); });
  $('visorBajar').addEventListener('click', function () { var it = visor.lista[visor.i]; if (it) descargar([it], false); });
  $('visorElegir').addEventListener('click', function () { var it = visor.lista[visor.i]; if (it && sel.activo) { alternarSel(it.id); pintarBotonesVisor(); } });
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
    if (!window.confirm(t(it.tipo === 'video' ? '¿Eliminar este video de tu pasaporte?' : '¿Eliminar esta foto de tu pasaporte?'))) return;
    var b = $('visorBorrar'); b.disabled = true;
    llamar('borrarRecuerdo', token, it.id).then(function () {
      var quitar = function (l) { return l.filter(function (x) { return x.id !== it.id; }); };
      rec.datos.mias = quitar(rec.datos.mias);
      if (memoria[rec.sello.clave]) memoria[rec.sello.clave].mias = quitar(memoria[rec.sello.clave].mias);
      visor.lista = quitar(visor.lista);
      if (visor.i >= visor.lista.length) visor.i = visor.lista.length - 1;
      pintarRecuerdo();
      if (visor.lista.length) pintarVisor(); else cerrarVisor();
      aviso(t('Eliminado.'));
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
    $('qrSub').textContent = v ? v.viaje + ' · ' + fechaBonita(v.fecha) : t('Aún no tienes viajes reservados');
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
    $('bolOtro').textContent = t('Viaje {i} de {n}  ›', { i: boleto.i + 1, n: l.length });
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
  /** Saludo y explicación de arriba del formulario (se vuelven a poner si cambia el idioma). */
  // «Pasajero Invitado 1»: nombre provisional de quien se sumó a último momento sin datos (5 dic 2026); no se le propone.
  function nombreConocido() { var n = String(datos.nombre || '').trim(); return /^pasajero invitado\b/i.test(n) ? '' : n; }
  function textosFormulario() {
    var palabras = nombreConocido().split(/\s+/).filter(Boolean), c = datos.confirmar;
    $('bHola').textContent = t('¡Hola, {nombre}!', { nombre: palabras[0] || t('viajero') });
    var tenemos = !!(c && (c.correo || c.nacimiento || c.telefono || c.cedula));
    $('bTexto').textContent = t(tenemos ? 'Revisa que tus datos estén bien y corrige lo que haga falta. Solo te lo pedimos esta vez.'
                                        : 'Antes de abrir tu pasaporte, completa tus datos. Solo te lo pedimos esta vez.');
  }
  function mostrarFormulario() {
    var palabras = nombreConocido().split(/\s+/).filter(Boolean);
    var corte = palabras.length >= 4 ? 2 : 1;
    $('fNombres').value = palabras.slice(0, corte).join(' ');
    $('fApellidos').value = palabras.slice(corte).join(' ');
    textosFormulario();
    var c = datos.confirmar;
    formulario.todo = !!c;
    formulario.cedulaYa = c ? (c.cedula || '') : '';
    if (c) {
      $('fNacimiento').value = c.nacimiento || '';
      $('fTelefono').value = c.telefono || '';
      $('fCorreo').value = c.correo || '';
      $('cedulaYaTexto').textContent = formulario.cedulaYa;
    }
    mostrar('campoNacimiento', formulario.todo || datos.faltan.nacimiento);
    mostrar('campoTelefono', formulario.todo || datos.faltan.telefono);
    mostrar('campoCorreo', formulario.todo || datos.faltan.correo);
    mostrar('campoCedula', formulario.todo ? !formulario.cedulaYa : !!datos.faltan.cedula);
    mostrar('cedulaYa', !!formulario.cedulaYa);
    mostrar('bienvenida', true); mostrar('app', false);
  }
  $('tarjetaDatos').addEventListener('click', function () { mostrarFormulario(); window.scrollTo(0, 0); });
  $('fVolver').addEventListener('click', function () { mostrar('bienvenida', false); mostrar('app', true); window.scrollTo(0, 0); });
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
    if (problema) { err.textContent = t(problema); err.classList.remove('oculto'); return; }
    var b = $('fGuardar'); b.disabled = true; b.textContent = t('Guardando…');
    // Junto con sus datos se guarda el idioma que ve en pantalla (aunque no haya tocado «Español | English»)
    Promise.all([
      llamar('idioma', token, LANG).catch(function () {}),
      llamar('completarPerfil', token, f.nombres, f.apellidos, f.nacimiento, f.telefono, f.correo, true, $('fNovedades').checked, f.cedula)
    ]).then(function () { return cargar(true); })
      .catch(function (e) { err.textContent = e.message; err.classList.remove('oculto'); })
      .finally(function () { b.disabled = false; b.textContent = t('Guardar y abrir mi pasaporte'); });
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
  /** No sabemos nada de esta persona: sin cédula, WhatsApp ni correo (p. ej. se sumó al viaje a último momento). */
  function sinNingunDato(d) {
    return !!(d && !d.perfilCompleto && d.faltan && d.faltan.cedula && d.faltan.telefono && d.faltan.correo);
  }
  function abrir() {
    var p = $('portada'), visible = !p.classList.contains('oculto');
    try { sessionStorage.setItem('pasaporteAbierto', '1'); } catch (e) {}
    // Pasaporte primero (pedido de Jordan, 2 dic 2026): se abre directo y los datos se completan después, desde la tarjeta.
    // Excepción (Jordan, 5 dic 2026): si no tenemos ningún dato suyo, el formulario sale solo (una vez por visita;
    // con «Ahora no, ver mi pasaporte» lo puede dejar para después).
    if (datos) {
      var pedir = false;
      if (sinNingunDato(datos)) {
        try { pedir = sessionStorage.getItem('pasaporteFormulario') !== '1'; sessionStorage.setItem('pasaporteFormulario', '1'); } catch (e) { pedir = true; }
      }
      if (pedir) mostrarFormulario(); else { mostrar('bienvenida', false); mostrar('app', true); }
    }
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

  /* ---------- sin internet: el pasaporte queda guardado en el celular ----------
   * Cada vez que abre con señal se guardan sus datos (solo en su celular, con su link). La próxima vez se ve al
   * instante con lo guardado y se actualiza cuando responde el servidor; sin señal se queda con lo guardado.
   * La página, las imágenes y las fuentes las guarda sw.js. */
  var CLAVE_DATOS = 'pasaporteDatos';
  function datosGuardados() {
    try { var g = JSON.parse(leer(CLAVE_DATOS) || 'null'); return g && g.t === token && g.d ? g.d : null; } catch (e) { return null; }
  }
  var mostrado = false;
  function usarDatos(d, directo) {
    datos = d; estado('');
    if (d.idioma === 'es' || d.idioma === 'en') { LANG = d.idioma; guardar('idioma', LANG); }
    aplicarIdioma(); pintar();
    setTimeout(guardarImagenes, 1500);
    if (mostrado && !directo) return;   // ya está en pantalla (con lo guardado): solo se actualiza
    mostrado = true;
    var yaAbierto = false;
    try { yaAbierto = sessionStorage.getItem('pasaporteAbierto') === '1'; } catch (e) {}
    if (directo || yaAbierto) abrir(); else mostrarPortada();
  }
  function cargar(directo) {
    var g = !mostrado && !directo ? datosGuardados() : null;
    if (g) usarDatos(g, false);
    return llamar('pasaporte', token).then(function (d) {
      guardar(CLAVE_DATOS, JSON.stringify({ t: token, cuando: Date.now(), d: d }));
      usarDatos(d, directo);
    }).catch(function (e) {
      if (e.codigo === 'PASAPORTE') {
        try { localStorage.removeItem(CLAVE_DATOS); } catch (x) {}
        estado(e.message); return;
      }
      if (mostrado) { aviso(t('Sin conexión: estás viendo tu pasaporte guardado.'), 4500); return; }
      estado(e.message || t('No pudimos abrir tu pasaporte.'));
    });
  }

  /* Imágenes de los sellos y de los viajes: se guardan apenas abre con señal, para verlas después sin señal. */
  function guardarImagenes() {
    if (!datos || !window.caches || navigator.onLine === false) return;
    var urls = [];
    (datos.sellos || []).forEach(function (s) { if (s.img) urls.push(s.img); });
    (datos.proximas || []).forEach(function (v) { if (v.foto) urls.push(v.foto); if (v.sello) urls.push(v.sello); });
    urls = urls.filter(function (u, i) { return urls.indexOf(u) === i && String(u).indexOf(location.origin + '/') === 0; });
    caches.open('pasaporte-img-v1').then(function (c) {
      urls.forEach(function (u) {
        c.match(u).then(function (m) {
          if (!m) return fetch(u, { credentials: 'omit' }).then(function (r) { if (r && r.ok) return c.put(u, r); });
        }).catch(function () {});
      });
    }).catch(function () {});
  }
  if ('serviceWorker' in navigator) {
    try {
      var urlSW = 'sw.js';
      if (window.trustedTypes && window.trustedTypes.createPolicy) {
        urlSW = window.trustedTypes.createPolicy('pasaporte-sw', { createScriptURL: function (u) { if (u === 'sw.js') return u; throw new Error('URL no permitida'); } }).createScriptURL('sw.js');
      }
      navigator.serviceWorker.register(urlSW).catch(function () {});
    } catch (e) {}
  }

  /* ---------- se actualiza sola (también desde el ícono de inicio del celular) ----------
   * Al abrir el pasaporte y cada vez que vuelve a la pantalla, mira version.json sin caché. Si hay una
   * versión más nueva que esta, recarga con «&v=N» en la dirección: así el celular no usa la copia
   * guardada de la página. IMPORTANTE: cada vez que se cambie la página, subir VERSION aquí y en version.json. */
  var VERSION = 26;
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

  /* Cambiar de idioma: se ve al instante y se guarda en su pasaporte (para su pase de Wallet y sus avisos). */
  function cambiarIdioma(l) {
    if ((l !== 'es' && l !== 'en') || l === LANG) return;
    LANG = l; guardar('idioma', l);
    aplicarIdioma();
    if (!datos) return;
    pintar();
    if (!$('bienvenida').classList.contains('oculto')) textosFormulario();
    if (token) llamar('idioma', token, l).then(function () { datos.idioma = l; }, function () {});
  }
  Array.prototype.forEach.call(document.querySelectorAll('[data-idioma]'), function (b) {
    b.addEventListener('click', function () { cambiarIdioma(b.getAttribute('data-idioma')); });
  });

  aplicarIdioma();
  if (!token) estado(t('Abre tu pasaporte con el link que te mandó Explore It por WhatsApp.'));
  else { cargar(false); revisarVersion(); }
})();
