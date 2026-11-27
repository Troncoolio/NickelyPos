import { NavLink, Navigate, Route, Routes } from 'react-router-dom';
import PuntoVenta from './pages/PuntoVenta';
import Inventario from './pages/Inventario';
import Ventas from './pages/Ventas';
import Ticket from './pages/Ticket';

export default function App() {
  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">N</span>
          <span>Nickely <small>Papelería</small></span>
        </div>
        <nav>
          <NavLink to="/venta">Punto de venta</NavLink>
          <NavLink to="/inventario">Inventario</NavLink>
          <NavLink to="/ventas">Ventas</NavLink>
        </nav>
      </header>
      <main className="content">
        <Routes>
          <Route path="/" element={<Navigate to="/venta" replace />} />
          <Route path="/venta" element={<PuntoVenta />} />
          <Route path="/inventario" element={<Inventario />} />
          <Route path="/ventas" element={<Ventas />} />
          <Route path="/ticket/:id" element={<Ticket />} />
          <Route path="*" element={<Navigate to="/venta" replace />} />
        </Routes>
      </main>
    </div>
  );
}
