import { forwardRef } from 'react';
import { NEGOCIO } from '../config';
import { fechaHora, money, METODOS_PAGO } from '../format';

// Estilos del ticket. Se inyectan en la página y también en el iframe de
// impresión, de modo que lo impreso sea idéntico a lo que se ve en pantalla.
export const TICKET_CSS = `
.ticket { width: 72mm; margin: 0 auto; padding: 4mm 3mm; background: #fff; color: #000;
  font-family: 'Courier New', Consolas, monospace; font-size: 12px; line-height: 1.35; }
.ticket .t-center { text-align: center; }
.ticket .t-name { font-size: 16px; font-weight: 700; letter-spacing: .5px; }
.ticket .t-sep { border-top: 1px dashed #000; margin: 6px 0; }
.ticket table { width: 100%; border-collapse: collapse; }
.ticket th { text-align: left; font-weight: 700; border-bottom: 1px dashed #000; }
.ticket td, .ticket th { padding: 1px 0; vertical-align: top; }
.ticket .t-num { text-align: right; white-space: nowrap; }
.ticket .t-sub { font-size: 11px; color: #222; }
.ticket .t-row { display: flex; justify-content: space-between; }
.ticket .t-total { font-size: 15px; font-weight: 700; }
`;

const TicketView = forwardRef(function TicketView({ venta }, ref) {
  return (
    <>
      <style>{TICKET_CSS}</style>
      <div className="ticket" ref={ref}>
        <div className="t-center">
          <div className="t-name">{NEGOCIO.nombre}</div>
          {NEGOCIO.direccion && <div>{NEGOCIO.direccion}</div>}
          {NEGOCIO.telefono && <div>{NEGOCIO.telefono}</div>}
          {NEGOCIO.rfc && <div>RFC: {NEGOCIO.rfc}</div>}
        </div>
        <div className="t-sep" />
        <div className="t-row"><span>Folio:</span><span>{venta.folio}</span></div>
        <div className="t-row"><span>Fecha:</span><span>{fechaHora(venta.fecha)}</span></div>
        <div className="t-sep" />
        <table>
          <thead>
            <tr><th>Cant</th><th>Descripción</th><th className="t-num">Importe</th></tr>
          </thead>
          <tbody>
            {venta.detalles.map((d, i) => (
              <tr key={i}>
                <td>{d.cantidad}</td>
                <td>
                  {d.nombre}
                  <div className="t-sub">@ {money(d.precioUnitario)}</div>
                </td>
                <td className="t-num">{money(d.importe)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div className="t-sep" />
        <div className="t-row t-total"><span>TOTAL</span><span>{money(venta.total)}</span></div>
        <div className="t-row"><span>{METODOS_PAGO[venta.metodoPago]}</span><span>{money(venta.pagoCon)}</span></div>
        {venta.metodoPago === 'EFECTIVO' && (
          <div className="t-row"><span>Cambio</span><span>{money(venta.cambio)}</span></div>
        )}
        <div className="t-row t-sub"><span>Artículos</span><span>{venta.articulos}</span></div>
        <div className="t-sep" />
        <div className="t-center">{NEGOCIO.mensaje}</div>
      </div>
    </>
  );
});

export default TicketView;

/**
 * Imprime solo el ticket usando un iframe oculto (no imprime menús ni
 * botones de la aplicación). Pensado para impresoras térmicas de 80 mm.
 */
export function imprimirTicket(el) {
  if (!el) return;
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
  document.body.appendChild(iframe);
  const doc = iframe.contentDocument;
  doc.open();
  doc.write(`<!doctype html><html><head><meta charset="utf-8"><title>Ticket</title>
    <style>@page { margin: 0; } body { margin: 0; } ${TICKET_CSS}</style></head>
    <body>${el.outerHTML}</body></html>`);
  doc.close();
  iframe.contentWindow.focus();
  iframe.contentWindow.print();
  setTimeout(() => iframe.remove(), 1000);
}
