import { useCallback, useEffect, useState } from 'react';
import { api } from '../api';
import { money } from '../format';
import { STOCK_BAJO } from '../config';
import ProductoForm from '../components/ProductoForm';
import StockForm from '../components/StockForm';

export default function Inventario() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [q, setQ] = useState('');
  const [categoria, setCategoria] = useState('');
  const [soloBajo, setSoloBajo] = useState(false);
  const [editando, setEditando] = useState(undefined); // undefined=cerrado, null=nuevo
  const [ajustando, setAjustando] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const cargar = useCallback(async () => {
    setCargando(true);
    try {
      const [lista, cats] = await Promise.all([
        api.productos.listar(q, categoria),
        api.productos.categorias(),
      ]);
      setProductos(lista);
      setCategorias(cats);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  }, [q, categoria]);

  // Recarga con un pequeño retraso mientras se escribe en el buscador.
  useEffect(() => {
    const t = setTimeout(cargar, 250);
    return () => clearTimeout(t);
  }, [cargar]);

  async function eliminar(p) {
    if (!window.confirm(`¿Eliminar "${p.nombre}"? Las ventas anteriores conservarán sus datos.`)) return;
    try {
      await api.productos.eliminar(p.id);
      cargar();
    } catch (err) {
      setError(err.message);
    }
  }

  const visibles = soloBajo ? productos.filter((p) => p.stock <= STOCK_BAJO) : productos;
  const valorInventario = productos.reduce((s, p) => s + Number(p.precio) * p.stock, 0);
  const bajos = productos.filter((p) => p.stock <= STOCK_BAJO).length;

  return (
    <section>
      <div className="page-head">
        <h1>Inventario</h1>
        <button className="btn primary" onClick={() => setEditando(null)}>+ Nuevo producto</button>
      </div>

      <div className="stats">
        <div className="stat"><span>Productos</span><strong>{productos.length}</strong></div>
        <div className="stat"><span>Valor del inventario</span><strong>{money(valorInventario)}</strong></div>
        <div className={`stat ${bajos ? 'warn' : ''}`}><span>Con stock bajo (≤{STOCK_BAJO})</span><strong>{bajos}</strong></div>
      </div>

      <div className="toolbar">
        <input className="grow" placeholder="Buscar por nombre o código…" value={q}
               onChange={(e) => setQ(e.target.value)} />
        <select value={categoria} onChange={(e) => setCategoria(e.target.value)}>
          <option value="">Todas las categorías</option>
          {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className="check">
          <input type="checkbox" checked={soloBajo} onChange={(e) => setSoloBajo(e.target.checked)} />
          Solo stock bajo
        </label>
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Código</th><th>Nombre</th><th>Categoría</th>
              <th className="num">Precio</th><th className="num">Stock</th><th />
            </tr>
          </thead>
          <tbody>
            {visibles.map((p) => (
              <tr key={p.id}>
                <td className="mono">{p.codigoBarras}</td>
                <td>{p.nombre}</td>
                <td><span className="tag">{p.categoria}</span></td>
                <td className="num">{money(p.precio)}</td>
                <td className="num">
                  <span className={p.stock <= STOCK_BAJO ? 'badge warn' : 'badge'}>{p.stock}</span>
                </td>
                <td className="actions">
                  <button className="btn sm" onClick={() => setAjustando(p)}>± Stock</button>
                  <button className="btn sm" onClick={() => setEditando(p)}>Editar</button>
                  <button className="btn sm danger" onClick={() => eliminar(p)}>Eliminar</button>
                </td>
              </tr>
            ))}
            {!visibles.length && (
              <tr><td colSpan={6} className="empty">{cargando ? 'Cargando…' : 'Sin productos'}</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {editando !== undefined && (
        <ProductoForm
          producto={editando}
          categorias={categorias}
          onClose={() => setEditando(undefined)}
          onSaved={() => { setEditando(undefined); cargar(); }}
        />
      )}
      {ajustando && (
        <StockForm
          producto={ajustando}
          onClose={() => setAjustando(null)}
          onSaved={() => { setAjustando(null); cargar(); }}
        />
      )}
    </section>
  );
}
