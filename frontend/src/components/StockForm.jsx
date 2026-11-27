import { useState } from 'react';
import Modal from './Modal';
import { api } from '../api';

/** Entrada de mercancía (+) o ajuste por merma (−). */
export default function StockForm({ producto, onClose, onSaved }) {
  const [cantidad, setCantidad] = useState('');
  const [error, setError] = useState('');
  const n = parseInt(cantidad, 10);

  async function guardar(e) {
    e.preventDefault();
    if (!n) return setError('Escribe una cantidad distinta de cero');
    try {
      onSaved(await api.productos.ajustarStock(producto.id, n));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <Modal title="Ajustar stock" onClose={onClose} width={420}>
      <form onSubmit={guardar} className="form">
        <p className="muted">
          {producto.nombre}<br />Stock actual: <strong>{producto.stock}</strong>
          {n ? <> → nuevo: <strong>{producto.stock + n}</strong></> : null}
        </p>
        <label className="field">
          <span>Cantidad (usa negativo para restar)</span>
          <input type="number" step="1" autoFocus value={cantidad}
                 onChange={(e) => setCantidad(e.target.value)} />
        </label>
        {error && <div className="alert error">{error}</div>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn primary">Aplicar</button>
        </div>
      </form>
    </Modal>
  );
}
