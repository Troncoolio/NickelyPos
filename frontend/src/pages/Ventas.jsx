import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { fechaHora, hoyISO, money, METODOS_PAGO } from '../format';

export default function Ventas() {
  const [desde, setDesde] = useState(hoyISO());
  const [hasta, setHasta] = useState(hoyISO());
  const [ventas, setVentas] = useState([]);
  const [error, setError] = useState('');

  useEffect(() => {
    api.ventas.listar(desde, hasta)
      .then((v) => { setVentas(v); setError(''); })
      .catch((err) => setError(err.message));
  }, [desde, hasta]);

  const total = ventas.reduce((s, v) => s + Number(v.total), 0);
  const porMetodo = Object.keys(METODOS_PAGO).map((m) => ({
    metodo: m,
    total: ventas.filter((v) => v.metodoPago === m).reduce((s, v) => s + Number(v.total), 0),
  }));

  return (
    <section>
      <div className="page-head">
        <h1>Ventas</h1>
        <div className="toolbar compact">
          <label>Desde <input type="date" value={desde} onChange={(e) => setDesde(e.target.value)} /></label>
          <label>Hasta <input type="date" value={hasta} onChange={(e) => setHasta(e.target.value)} /></label>
        </div>
      </div>

      <div className="stats">
        <div className="stat"><span>Ventas</span><strong>{ventas.length}</strong></div>
        <div className="stat"><span>Total vendido</span><strong>{money(total)}</strong></div>
        {porMetodo.map((m) => (
          <div className="stat" key={m.metodo}><span>{METODOS_PAGO[m.metodo]}</span><strong>{money(m.total)}</strong></div>
        ))}
      </div>

      {error && <div className="alert error">{error}</div>}

      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr><th>Folio</th><th>Fecha</th><th className="num">Artículos</th><th>Pago</th><th className="num">Total</th><th /></tr>
          </thead>
          <tbody>
            {ventas.map((v) => (
              <tr key={v.id}>
                <td className="mono">{v.folio}</td>
                <td>{fechaHora(v.fecha)}</td>
                <td className="num">{v.articulos}</td>
                <td>{METODOS_PAGO[v.metodoPago]}</td>
                <td className="num strong">{money(v.total)}</td>
                <td className="actions"><Link className="btn sm" to={`/ticket/${v.id}`}>Ver ticket</Link></td>
              </tr>
            ))}
            {!ventas.length && <tr><td colSpan={6} className="empty">Sin ventas en este periodo</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
