import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api';
import TicketView, { imprimirTicket } from '../components/TicketView';

/** Reimpresión de tickets desde el historial de ventas. */
export default function Ticket() {
  const { id } = useParams();
  const [venta, setVenta] = useState(null);
  const [error, setError] = useState('');
  const ref = useRef(null);

  useEffect(() => {
    api.ventas.obtener(id).then(setVenta).catch((err) => setError(err.message));
  }, [id]);

  return (
    <section>
      <div className="page-head">
        <h1>Ticket {venta?.folio}</h1>
        <div className="toolbar compact">
          <Link className="btn" to="/ventas">← Ventas</Link>
          <button className="btn primary" disabled={!venta} onClick={() => imprimirTicket(ref.current)}>Imprimir</button>
        </div>
      </div>
      {error && <div className="alert error">{error}</div>}
      {venta && <div className="ticket-preview"><TicketView ref={ref} venta={venta} /></div>}
    </section>
  );
}
