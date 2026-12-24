"""Convierte inventario.xlsx en catalogo.db. Uso: python importar.py"""
import os, re, sqlite3
import openpyxl

# Lista blanca: ninguna otra columna (p. ej. Precio_Compra) entra a la base
CAMPOS = {'id': 'COD', 'producto': 'MARCA', 'pantalla': 'PANTALLA', 'procesador': 'PROCESADOR',
          'ram': 'RAM', 'adRam': 'AD_RAM', 'disco': 'DISCO', 'adDisco': 'AD_DISCO', 'video': 'VIDEO',
          'bateria': 'BATERIA', 'cargador': 'CARGADOR', 'tipo': 'TIPO', 'estado': 'ESTADO',
          'precioVenta': 'PRECIO', 'detalles': 'DETALLES', 'imagenUrl': 'IMAGEN', 'stock': 'STOCK'}

def texto(v):
    if v is None:
        return ''
    if isinstance(v, float) and v.is_integer():
        v = int(v)
    return str(v).strip()

def numero(v):
    if isinstance(v, (int, float)):
        return v
    s = re.sub(r'[^\d.,]', '', str(v or ''))
    if ',' in s:
        s = s.replace('.', '').replace(',', '.')
    try:
        return float(s)
    except ValueError:
        return 0

def imagen(v):
    m = re.search(r'(?:/d/|[?&]id=)([-\w]{20,})', v)
    return f'https://drive.google.com/thumbnail?id={m[1]}&sz=w600' if m else v

filas = openpyxl.load_workbook('inventario.xlsx', data_only=True)['INVENTARIO_AMERICA'].iter_rows(values_only=True)
titulos = [texto(t).upper() for t in next(filas)]
productos = []
for fila in filas:
    r = dict(zip(titulos, fila))
    p = {campo: texto(r.get(col)) for campo, col in CAMPOS.items()}
    if not p['id'] and not p['producto']:
        continue
    p['marca'] = (p['producto'].split() or [''])[0].upper()
    p['precioVenta'] = numero(r.get('PRECIO'))
    p['stock'] = int(numero(r.get('STOCK'))) if 'STOCK' in titulos else 1
    p['imagenUrl'] = imagen(p['imagenUrl'])
    p['tipo'] = p['tipo'].upper()
    if p['ram'].isdigit():
        p['ram'] += ' GB'
    if p['disco'].isdigit():
        p['disco'] += ' TB' if int(p['disco']) <= 4 else ' GB'
    b = numero(r.get('BATERIA'))
    if isinstance(r.get('BATERIA'), float) and 0 < b <= 1:
        p['bateria'] = f'{round(b * 100)} %'
    productos.append(p)

if os.path.exists('catalogo.db'):
    os.remove('catalogo.db')
db = sqlite3.connect('catalogo.db')
cols = list(productos[0])
tipos = {'precioVenta': 'REAL', 'stock': 'INTEGER'}
db.execute('CREATE TABLE productos (%s)' % ', '.join(f'{c} {tipos.get(c, "TEXT")}' for c in cols))
db.executemany('INSERT INTO productos VALUES (%s)' % ','.join('?' * len(cols)),
               [[p[c] for c in cols] for p in productos])
db.commit()
db.close()
print(len(productos), 'productos guardados en catalogo.db')
