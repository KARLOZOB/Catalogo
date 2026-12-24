var CFG = { store: 'EMANUEL', whatsapp: '59175911445', currency: 'Bs.' };
var DATA = [];
var GRUPOS = [['marca', 'Marca'], ['fProc', 'Procesador'], ['fRam', 'RAM'], ['fTipo', 'Tipo'], ['fEstado', 'Estado']];
var sel = {};
GRUPOS.forEach(function (g) { sel[g[0]] = []; });
var consulta = '';

function $(id) { return document.getElementById(id); }
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim(); }
function el(tag, cls, txt) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt) e.textContent = txt;
  return e;
}
function precio(n) { return n ? CFG.currency + ' ' + n.toLocaleString('es-BO') : 'Consultar precio'; }
function wa(p, cls) {
  var a = el('a', 'wa ' + cls, 'WhatsApp');
  var msg = 'Hola, me interesa ' + (p ? p.producto + ' (COD: ' + p.id + ')' : 'un equipo de ' + CFG.store);
  a.href = 'https://wa.me/' + CFG.whatsapp + '?text=' + encodeURIComponent(msg);
  a.target = '_blank';
  a.rel = 'noopener';
  return a;
}
/* Agrupa textos distintos ("8GB DDR4", "8 GB") en una sola opción de filtro */
function familia(t) {
  t = String(t || '').toUpperCase();
  var m;
  if (!t) return '';
  if ((m = t.match(/ULTRA\s*(\d)/))) return 'Core Ultra ' + m[1];
  if ((m = t.match(/\bI([3579])\b/))) return 'Core i' + m[1];
  if ((m = t.match(/RYZEN\s*(\d)/))) return 'Ryzen ' + m[1];
  if (/HELIO|DIMENSITY|MEDIATEK/.test(t)) return 'MediaTek';
  var otros = ['Celeron', 'Pentium', 'Snapdragon', 'Unisoc', 'Exynos'];
  for (var i = 0; i < otros.length; i++) if (t.indexOf(otros[i].toUpperCase()) > -1) return otros[i];
  return 'Otros';
}
function preparar(p) {
  var ram = String(p.ram || '').match(/\d+/);
  p.fProc = familia(p.procesador);
  p.fRam = ram ? ram[0] + ' GB' : '';
  p.fTipo = String(p.tipo || '').trim().toUpperCase();
  p.fEstado = String(p.estado || '').trim().toUpperCase();
}
function alternar(campo, v) {
  var i = sel[campo].indexOf(v);
  if (i > -1) sel[campo].splice(i, 1); else sel[campo].push(v);
  pintar();
}
function chip(texto, activo, accion) {
  var b = el('button', 'chip' + (activo ? ' activo' : ''), texto);
  b.type = 'button';
  b.setAttribute('aria-pressed', activo);
  b.onclick = accion;
  return b;
}
function opciones(caja, campo) {
  var vistos = {};
  DATA.forEach(function (p) { if (p[campo]) vistos[p[campo]] = true; });
  Object.keys(vistos).sort(function (a, b) { return a.localeCompare(b, 'es', { numeric: true }); }).forEach(function (v) {
    caja.appendChild(chip(v, sel[campo].indexOf(v) > -1, function () { alternar(campo, v); }));
  });
}
function foto(p) {
  var d = el('div', 'foto', p.imagenUrl ? '' : 'Sin foto');
  if (p.imagenUrl) {
    var i = el('img');
    i.loading = 'lazy';
    i.alt = p.producto;
    i.referrerPolicy = 'no-referrer';
    i.onerror = function () { i.remove(); d.appendChild(document.createTextNode('Sin foto')); };
    i.src = p.imagenUrl;
    d.appendChild(i);
  }
  d.appendChild(el('span', 'etiqueta izq' + (p.stock > 0 ? '' : ' sin'), p.stock > 0 ? 'Disponible' : 'Sin stock'));
  if (p.estado) d.appendChild(el('span', 'etiqueta der', p.estado));
  return d;
}
function tarjeta(p) {
  var c = el('article', 'tarjeta'), img = foto(p);
  img.onclick = function () { abrir(p); };
  c.appendChild(img);
  var t = el('div', 'cuerpo');
  var n = el('button', 'nombre');
  n.type = 'button';
  n.appendChild(el('h2', '', p.producto));
  n.appendChild(el('small', '', [p.tipo, p.id].filter(Boolean).join(', ')));
  n.onclick = img.onclick;
  t.appendChild(n);
  var specs = el('div', 'specs');
  [['Procesador', p.procesador], ['RAM', p.ram], ['Disco', p.disco]].forEach(function (f) {
    var x = el('div', 'tenue', f[0]);
    x.appendChild(el('b', '', f[1] || '-'));
    specs.appendChild(x);
  });
  t.appendChild(specs);
  if (p.detalles) t.appendChild(el('p', 'falla', 'Detalle: ' + p.detalles));
  c.appendChild(t);
  var abajo = el('div', 'abajo linea');
  abajo.appendChild(el('span', 'precio', precio(p.precioVenta)));
  abajo.appendChild(wa(p, ''));
  c.appendChild(abajo);
  return c;
}
function abrir(p) {
  var d = $('ficha');
  d.textContent = '';
  var cab = el('div', 'cabeza linea');
  cab.appendChild(el('h2', '', p.producto));
  var x = el('button', 'enlace', 'Cerrar');
  x.onclick = function () { d.close(); };
  cab.appendChild(x);
  d.appendChild(cab);
  d.appendChild(foto(p));
  var c = el('div', 'cuerpo');
  c.appendChild(el('p', 'precio', precio(p.precioVenta)));
  var lista = el('div');
  [['Código', p.id], ['Tipo', p.tipo], ['Estado', p.estado], ['Pantalla', p.pantalla], ['Procesador', p.procesador],
   ['RAM', p.ram], ['Ampliación RAM', p.adRam], ['Disco', p.disco], ['Ampliación disco', p.adDisco],
   ['Video', p.video], ['Batería', p.bateria], ['Cargador', p.cargador], ['Detalles y fallas', p.detalles]].forEach(function (f) {
    if (!f[1]) return;
    var fila = el('div', 'dato');
    fila.appendChild(el('span', 'tenue', f[0]));
    fila.appendChild(el('span', '', f[1]));
    lista.appendChild(fila);
  });
  c.appendChild(lista);
  d.appendChild(c);
  var pie = el('div', 'pie');
  pie.appendChild(wa(p, 'principal'));
  pie.firstChild.className = 'wa principal';
  pie.firstChild.style.background = 'var(--verde)';
  d.appendChild(pie);
  d.showModal();
}
function pintar() {
  var lista = DATA.filter(function (p) {
    return GRUPOS.every(function (g) { var s = sel[g[0]]; return !s.length || s.indexOf(p[g[0]]) > -1; }) &&
      p.texto.indexOf(consulta) > -1;
  });
  var marcas = $('marcas'), pos = marcas.scrollLeft;
  marcas.textContent = '';
  marcas.appendChild(chip('Todos', !sel.marca.length, function () { sel.marca = []; pintar(); }));
  opciones(marcas, 'marca');
  marcas.scrollLeft = pos;
  var grupos = $('grupos');
  grupos.textContent = '';
  GRUPOS.forEach(function (g) {
    var s = el('section');
    s.appendChild(el('h3', '', g[1]));
    var o = el('div', 'opciones');
    opciones(o, g[0]);
    s.appendChild(o);
    grupos.appendChild(s);
  });
  $('grid').textContent = '';
  lista.forEach(function (p) { $('grid').appendChild(tarjeta(p)); });
  $('num').textContent = GRUPOS.reduce(function (n, g) { return n + sel[g[0]].length; }, 0);
  $('ver').textContent = 'Ver ' + lista.length + ' equipos';
  $('estado').textContent = lista.length ? lista.length + ' equipos' : 'No hay resultados. Quita algún filtro.';
}
$('q').oninput = function () { consulta = norm(this.value); pintar(); };
$('abrirFiltros').onclick = function () { $('filtros').showModal(); };
$('ver').onclick = function () { $('filtros').close(); };
Array.prototype.forEach.call(document.getElementsByClassName('limpiar'), function (b) {
  b.onclick = function () {
    GRUPOS.forEach(function (g) { sel[g[0]] = []; });
    consulta = '';
    $('q').value = '';
    pintar();
  };
});
$('waTop').href = wa(null, '').href;
async function cargar() {
  try {
    var SQL = await initSqlJs({ locateFile: function (f) { return 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/' + f; } });
    var res = await fetch('catalogo.db', { cache: 'no-cache' });
    if (!res.ok) throw new Error('no se encontró catalogo.db');
    var db = new SQL.Database(new Uint8Array(await res.arrayBuffer()));
    var st = db.prepare('SELECT * FROM productos');
    while (st.step()) {
      var p = st.getAsObject();
      p.texto = norm([p.id, p.producto, p.tipo, p.procesador, p.ram, p.disco, p.video, p.estado, p.detalles].join(' '));
      preparar(p);
      DATA.push(p);
    }
    st.free();
    db.close();
    pintar();
  } catch (err) {
    mostrarError(location.protocol === 'file:' ? 'no abras el archivo con doble clic; usa un servidor local o un hosting.' : err.message);
  }
}
cargar();
