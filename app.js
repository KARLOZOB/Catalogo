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
var ICONOS = {
  codigo: '<path d="M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM20 14v6h-6"/>',
  tipo: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M11 18h2"/>',
  estado: '<circle cx="12" cy="12" r="9"/><path d="M8 12l3 3 5-6"/>',
  pantalla: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/>',
  disco: '<rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 14h.01M11 14h.01"/>',
  video: '<rect x="3" y="6" width="13" height="12" rx="2"/><path d="M16 10l5-3v10l-5-3"/>',
  energia: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  aviso: '<path d="M12 3l10 18H2zM12 10v4M12 17h.01"/>'
};
function abrir(p) {
  var d = $('ficha');
  d.textContent = '';
  d.appendChild(el('div', 'asa'));
  var tope = el('div', 'tope linea'), titulo = el('div');
  titulo.appendChild(el('h2', '', p.producto));
  titulo.appendChild(el('small', '', (p.tipo ? p.tipo + ', ' : '') + 'ficha técnica'));
  tope.appendChild(titulo);
  var x = el('button', 'cerrar', 'Cerrar ✕');
  x.type = 'button';
  x.onclick = function () { d.close(); };
  tope.appendChild(x);
  d.appendChild(tope);

  var c = el('div', 'contenido');
  c.appendChild(foto(p));
  var fila = el('div', 'linea'), valor = el('div');
  valor.appendChild(el('small', '', 'Precio'));
  valor.appendChild(el('p', 'valor', precio(p.precioVenta)));
  fila.appendChild(valor);
  fila.appendChild(el('span', 'cod', 'COD: ' + p.id));
  c.appendChild(fila);
  var resumen = el('div', 'specs');
  [['Pantalla', p.pantalla], ['RAM', p.ram], ['Disco', p.disco]].forEach(function (f) {
    var caja = el('div', 'tenue', f[0]);
    caja.appendChild(el('b', '', f[1] || '-'));
    resumen.appendChild(caja);
  });
  c.appendChild(resumen);
  var tabla = el('div', 'tabla');
  [['codigo', 'Código', p.id], ['tipo', 'Tipo', p.tipo], ['estado', 'Estado', p.estado], ['pantalla', 'Pantalla', p.pantalla],
   ['chip', 'Procesador', p.procesador], ['chip', 'RAM', p.ram], ['chip', 'Ampliación RAM', p.adRam], ['disco', 'Disco', p.disco],
   ['disco', 'Ampliación disco', p.adDisco], ['video', 'Video', p.video], ['energia', 'Batería', p.bateria],
   ['energia', 'Cargador', p.cargador], ['aviso', 'Detalles y fallas', p.detalles]].forEach(function (f) {
    if (!f[2]) return;
    var dato = el('div', 'dato'), rotulo = el('span', 'rotulo'), icono = el('span');
    icono.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + ICONOS[f[0]] + '</svg>';
    rotulo.appendChild(icono);
    rotulo.appendChild(el('span', '', f[1]));
    dato.appendChild(rotulo);
    dato.appendChild(el('span', '', f[2]));
    tabla.appendChild(dato);
  });
  c.appendChild(tabla);
  d.appendChild(c);

  var pie = el('div', 'pie'), boton = wa(p, '');
  boton.textContent = 'Consultar por WhatsApp';
  pie.appendChild(boton);
  d.appendChild(pie);
  d.showModal();
  c.scrollTop = 0;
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
