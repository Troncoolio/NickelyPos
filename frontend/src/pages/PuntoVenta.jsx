import { useEffect, useRef, useState } from 'react';
import { api } from '../api';
import { money, METODOS_PAGO } from '../format';
import Modal from '../components/Modal';
import TicketView, { imprimirTicket } from '../components/TicketView';

export default function PuntoVenta() {
  const [carrito, setCarrito] = useState([]); // [{ producto, cantidad }]
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState([]);
  const [metodoPago, setMetodoPago] = useState('EFECTIVO');
  const [pagoCon, setPagoCon] = useState('');
  const [mensaje, setMensaje] = useState(null); // { tipo, texto }
  const [cobrando, setCobrando] = useState(false);
  const [ventaHecha, setVentaHecha] = useState(null);
  const scanRef = useRef(null);
  const ticketRef = useRef(null);

  const total = carrito.reduce((s, i) => s + Number(i.producto.precio) * i.cantidad, 0);
  const articulos = carrito.reduce((s, i) => s + i.cantidad, 0);
  const pago = metodoPago === 'EFECTIVO' ? Number(pagoCon || 0) : total;
  const cambio = pago - total;
  const puedeCobrar = carrito.length > 0 && !cobrando && (metodoPago !== 'EFECTIVO' || pagoCon === '' || cambio >= 0);

  const enfocar = () => setTimeout(() => scanRef.current?.focus(), 0);

  // Búsqueda por nombre mientras se escribe (no se dispara con códigos numéricos largos).
  useEffect(() => {
    const texto = busqueda.trim();
    if (texto.length < 2 || /^\d{6,}$/.test(texto)) {
      setResultados([]);
      return;
    }
    const t = setTimeout(() => {
      api.productos.listar(texto).then((r) => setResultados(r.slice(0, 8))).catch(() => {});
    }, 250);
    return () => clearTimeout(t);
  }, [busqueda]);

  // Atajos: F2 = cobrar.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'F2' && !ventaHecha) {
        e.preventDefault();
        cobrar();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  function agregar(producto, cantidad = 1) {
    if (producto.stock <= 0) {
      setMensaje({ tipo: 'error', texto: `"${producto.nombre}" está agotado` });
      return;
    }
    setCarrito((c) => {
      const existente = c.find((i) => i.producto.id === producto.id);
      if (existente) {
        if (existente.cantidad + cantidad > producto.stock) {
          setMensaje({ tipo: 'error', texto: `Solo hay ${producto.stock} de "${producto.nombre}"` });
          return c;
        }
        return c.map((i) => (i.producto.id === producto.id ? { ...i, cantidad: i.cantidad + cantidad } : i));
      }
      return [...c, { producto, cantidad }];
    });
    setMensaje(null);
    setBusqueda('');
    setResultados([]);
    enfocar();
  }

  // Enter en el buscador: primero intenta como código de barras (lector), luego por nombre.
  async function onScan(e) {
    e.preventDefault();
    const texto = busqueda.trim();
    if (!texto) return;
    try {
      agregar(await api.productos.porCodigo(texto));
    } catch (err) {
      if (err.status !== 404) return setMensaje({ tipo: 'error', texto: err.message });
      if (resultados.length === 1) return agregar(resultados[0]);
      setMensaje({ tipo: 'error', texto: `No se encontró el código "${texto}"` });
    }
  }

  function cambiarCantidad(id, valor) {
    const n = parseInt(valor, 10);
    setCarrito((c) => c.map((i) => {
      if (i.producto.id !== id) return i;
      if (Number.isNaN(n) || n < 1) return { ...i, cantidad: 1 };
      return { ...i, cantidad: Math.min(n, i.producto.stock) };
    }));
  }

  const quitar = (id) => setCarrito((c) => c.filter((i) => i.producto.id !== id));

  function cancelar() {
    if (carrito.length && !window.confirm('¿Cancelar la venta actual?')) return;
    setCarrito([]);
    setPagoCon('');
    setMensaje(null);
    enfocar();
  }

  async function cobrar() {
    if (!puedeCobrar) return;
    setCobrando(true);
    try {
      const venta = await api.ventas.registrar({
        items: carrito.map((i) => ({ productoId: i.producto.id, cantidad: i.cantidad })),
        metodoPago,
        pagoCon: metodoPago === 'EFECTIVO' && pagoCon !== '' ? Number(pagoCon) : null,
      });
      setVentaHecha(venta);
      setCarrito([]);
      setPagoCon('');
      setMetodoPago('EFECTIVO');
      setMensaje(null);
    } catch (err) {
      setMensaje({ tipo: 'error', texto: err.message });
    } finally {
      setCobrando(false);
    }
  }

  function nuevaVenta() {
    setVentaHecha(null);
    enfocar();
  }

  return (
    <section className="pos">
      <div className="pos-main">
        <form onSubmit={onScan} className="scan">
          <input
            ref={scanRef}
            autoFocus
            className="scan-input"
            placeholder="Escanea el código de barras o escribe el nombre del producto…"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
          />
          {resultados.length > 0 && (
            <ul className="suggest">
              {resultados.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => agregar(p)} disabled={p.stock <= 0}>
                    <span>{p.nombre}</span>
                    <span className="muted">{p.stock > 0 ? `${p.stock} disp.` : 'Agotado'} · {money(p.precio)}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </form>

        {mensaje && <div className={`alert ${mensaje.tipo}`}>{mensaje.texto}</div>}

        <div className="card table-wrap cart">
          <table className="table">
            <thead>
              <tr><th>Producto</th><th className="num">Precio</th><th className="num">Cant.</th><th className="num">Importe</th><th /></tr>
            </thead>
            <tbody>
              {carrito.map(({ producto: p, cantidad }) => (
                <tr key={p.id}>
                  <td>{p.nombre}<div className="muted mono small">{p.codigoBarras}</div></td>
                  <td className="num">{money(p.precio)}</td>
                  <td className="num">
                    <div className="qty">
                      <button className="btn sm" onClick={() => cambiarCantidad(p.id, cantidad - 1)}>−</button>
                      <input type="number" min="1" max={p.stock} value={cantidad}
                             onChange={(e) => cambiarCantidad(p.id, e.target.value)} />
                      <button className="btn sm" onClick={() => cambiarCantidad(p.id, cantidad + 1)}
                              disabled={cantidad >= p.stock}>+</button>
                    </div>
                  </td>
                  <td className="num strong">{money(Number(p.precio) * cantidad)}</td>
                  <td><button className="btn-icon" onClick={() => quitar(p.id)} aria-label="Quitar">×</button></td>
                </tr>
              ))}
              {!carrito.length && (
                <tr><td colSpan={5} className="empty">El carrito está vacío. Escanea un producto para comenzar.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <aside className="card pos-side">
        <div className="total-label">Total</div>
        <div className="total">{money(total)}</div>
        <div className="muted">{articulos} artículo(s)</div>

        <div className="pay-methods">
          {Object.entries(METODOS_PAGO).map(([k, v]) => (
            <button key={k} className={`btn ${metodoPago === k ? 'primary' : ''}`} onClick={() => setMetodoPago(k)}>{v}</button>
          ))}
        </div>

        {metodoPago === 'EFECTIVO' && (
          <>
            <label className="field">
              <span>Paga con</span>
              <input type="number" min="0" step="0.5" placeholder={money(total)} value={pagoCon}
                     onChange={(e) => setPagoCon(e.target.value)}
                     onKeyDown={(e) => e.key === 'Enter' && cobrar()} />
            </label>
            <div className={`change ${pagoCon !== '' && cambio < 0 ? 'neg' : ''}`}>
              <span>{pagoCon !== '' && cambio < 0 ? 'Falta' : 'Cambio'}</span>
              <strong>{money(pagoCon === '' ? 0 : Math.abs(cambio))}</strong>
            </div>
          </>
        )}

        <button className="btn primary big" onClick={cobrar} disabled={!puedeCobrar}>
          {cobrando ? 'Registrando…' : 'Cobrar (F2)'}
        </button>
        <button className="btn" onClick={cancelar} disabled={!carrito.length}>Cancelar venta</button>
      </aside>

      {ventaHecha && (
        <Modal title={`Venta ${ventaHecha.folio} registrada`} onClose={nuevaVenta} width={420}>
          {ventaHecha.metodoPago === 'EFECTIVO' && (
            <div className="change big-change"><span>Cambio</span><strong>{money(ventaHecha.cambio)}</strong></div>
          )}
          <div className="ticket-preview"><TicketView ref={ticketRef} venta={ventaHecha} /></div>
          <div className="form-actions">
            <button className="btn" onClick={() => imprimirTicket(ticketRef.current)}>Imprimir ticket</button>
            <button className="btn primary" autoFocus onClick={nuevaVenta}>Nueva venta</button>
          </div>
        </Modal>
      )}
    </section>
  );
}
