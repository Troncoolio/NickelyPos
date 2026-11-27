import { useState } from 'react';
import Modal from './Modal';
import { api } from '../api';

const VACIO = { codigoBarras: '', nombre: '', precio: '', stock: '0', categoria: '' };

/** Alta / edición de producto. `producto` = null para uno nuevo. */
export default function ProductoForm({ producto, categorias, onClose, onSaved }) {
  const [form, setForm] = useState(
    producto
      ? { ...producto, precio: String(producto.precio), stock: String(producto.stock) }
      : VACIO,
  );
  const [errores, setErrores] = useState({});
  const [error, setError] = useState('');
  const [guardando, setGuardando] = useState(false);

  const set = (campo) => (e) => setForm({ ...form, [campo]: e.target.value });

  async function guardar(e) {
    e.preventDefault();
    setGuardando(true);
    setError('');
    setErrores({});
    const body = {
      codigoBarras: form.codigoBarras,
      nombre: form.nombre,
      precio: form.precio === '' ? null : Number(form.precio),
      stock: form.stock === '' ? null : parseInt(form.stock, 10),
      categoria: form.categoria,
    };
    try {
      const saved = producto
        ? await api.productos.actualizar(producto.id, body)
        : await api.productos.crear(body);
      onSaved(saved);
    } catch (err) {
      setError(err.message);
      setErrores(err.errores || {});
    } finally {
      setGuardando(false);
    }
  }

  const campo = (name, label, props = {}) => (
    <label className="field">
      <span>{label}</span>
      <input value={form[name]} onChange={set(name)} {...props} />
      {errores[name] && <small className="field-error">{errores[name]}</small>}
    </label>
  );

  return (
    <Modal title={producto ? 'Editar producto' : 'Nuevo producto'} onClose={onClose}>
      <form onSubmit={guardar} className="form">
        {campo('codigoBarras', 'Código de barras', {
          autoFocus: true,
          placeholder: 'Escanéalo o escríbelo',
          // Evita que el Enter del lector envíe el formulario antes de tiempo.
          onKeyDown: (e) => e.key === 'Enter' && e.preventDefault(),
        })}
        {campo('nombre', 'Nombre')}
        <div className="form-row">
          {campo('precio', 'Precio', { type: 'number', step: '0.01', min: '0' })}
          {campo('stock', 'Stock', { type: 'number', step: '1', min: '0' })}
        </div>
        {campo('categoria', 'Categoría', { list: 'lista-categorias' })}
        <datalist id="lista-categorias">
          {categorias.map((c) => <option key={c} value={c} />)}
        </datalist>

        {error && <div className="alert error">{error}</div>}
        <div className="form-actions">
          <button type="button" className="btn" onClick={onClose}>Cancelar</button>
          <button type="submit" className="btn primary" disabled={guardando}>
            {guardando ? 'Guardando…' : 'Guardar'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
