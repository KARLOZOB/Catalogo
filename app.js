var CFG = { store: 'EMANUEL', whatsapp: '59175911445', currency: 'Bs.' };
var DATA = [];
var F = { q: '', marca: '', tipo: '' };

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
function foto(p) {
  var d = el('div', 'foto', p.imagenUrl ? '' : 'Sin foto');
  if (p.imagenUrl) {
    var i = el('img');
    i.loading = 'lazy';
    i.alt = p.producto;
    i.referrerPolicy = 'no-referrer';
    i.onerror = function () { d.textContent = 'Sin foto'; };
    i.src = p.imagenUrl;
    d.appendChild(i);
  }
  return d;
}
function badge(p) {
  return el('span', 'self-start rounded-full px-2 py-0.5 text-xs font-medium ' +
    (p.stock > 0 ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'),
    p.stock > 0 ? 'Disponible' : 'Sin stock');
}
function tarjeta(p) {
  var c = el('article', 'tarjeta');
  var b = el('button', 'text-left flex flex-col flex-1');
  b.type = 'button';
  var img = foto(p);
  img.className += ' w-full';
  b.appendChild(img);
  var t = el('div', 'p-3 flex flex-col gap-1 w-full');
  t.appendChild(badge(p));
  t.appendChild(el('h2', 'text-sm font-semibold leading-snug', p.producto));
  t.appendChild(el('p', 'text-xs text-neutral-500', [p.ram, p.disco, p.estado].filter(Boolean).join(' / ')));
  if (p.detalles) t.appendChild(el('p', 'text-xs text-amber-800 line-clamp-2', 'Detalle: ' + p.detalles));
  t.appendChild(el('p', 'text-base font-bold', precio(p.precioVenta)));
  b.appendChild(t);
  b.onclick = function () { abrir(p); };
  c.appendChild(b);
  c.appendChild(wa(p, 'mx-3 mb-3 py-2 text-sm'));
  return c;
}
function abrir(p) {
  var d = $('ficha');
  d.textContent = '';
  var x = el('button', 'sticky top-0 w-full bg-white text-right px-4 py-3 font-semibold', 'Cerrar');
  x.onclick = function () { d.close(); };
  d.appendChild(x);
  d.appendChild(foto(p));
  var c = el('div', 'p-4 flex flex-col gap-3');
  c.appendChild(badge(p));
  c.appendChild(el('h2', 'text-xl font-semibold', p.producto));
  c.appendChild(el('p', 'text-2xl font-bold', precio(p.precioVenta)));
  var dl = el('dl', 'text-sm divide-y divide-neutral-200');
  [['Código', p.id], ['Tipo', p.tipo], ['Estado', p.estado], ['Pantalla', p.pantalla], ['Procesador', p.procesador],
   ['RAM', p.ram], ['Ampliación RAM', p.adRam], ['Disco', p.disco], ['Ampliación disco', p.adDisco],
   ['Video', p.video], ['Batería', p.bateria], ['Cargador', p.cargador], ['Detalles y fallas', p.detalles]].forEach(function (f) {
    if (!f[1]) return;
    var fila = el('div', 'flex justify-between gap-4 py-2');
    fila.appendChild(el('dt', 'text-neutral-500', f[0]));
    fila.appendChild(el('dd', 'text-right font-medium', f[1]));
    dl.appendChild(fila);
  });
  c.appendChild(dl);
  c.appendChild(wa(p, 'py-3'));
  d.appendChild(c);
  d.showModal();
}
function chips(caja, campo, todos) {
  var vistos = {};
  DATA.forEach(function (p) { if (p[campo]) vistos[p[campo].trim().toUpperCase()] = true; });
  caja.textContent = '';
  [''].concat(Object.keys(vistos).sort()).forEach(function (v) {
    var b = el('button', 'chip' + (F[campo] === v ? ' activo' : ''), v || todos);
    b.type = 'button';
    b.setAttribute('aria-pressed', F[campo] === v);
    b.onclick = function () { F[campo] = v; pintar(); };
    caja.appendChild(b);
  });
}
function pintar() {
  chips($('marcas'), 'marca', 'Todas las marcas');
  chips($('tipos'), 'tipo', 'Todos los tipos');
  var lista = DATA.filter(function (p) {
    return (!F.marca || p.marca === F.marca) && (!F.tipo || p.tipo.trim().toUpperCase() === F.tipo) && p.texto.indexOf(F.q) > -1;
  });
  $('grid').textContent = '';
  lista.forEach(function (p) { $('grid').appendChild(tarjeta(p)); });
  $('estado').textContent = lista.length ? lista.length + ' productos' : 'No hay resultados. Prueba otra búsqueda o quita un filtro.';
}
$('q').oninput = function () { F.q = norm(this.value); pintar(); };
$('waTop').href = wa(null, '').href;
function mostrarError(detalle) {
  $('estado').textContent = 'No pudimos cargar el catálogo. Error: ' + detalle;
}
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
