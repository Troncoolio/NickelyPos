import { LOCALE, MONEDA } from './config';

const moneyFmt = new Intl.NumberFormat(LOCALE, { style: 'currency', currency: MONEDA });
const dateTimeFmt = new Intl.DateTimeFormat(LOCALE, { dateStyle: 'short', timeStyle: 'short' });

export const money = (n) => moneyFmt.format(Number(n || 0));

// El backend envía fechas locales sin zona ("2026-11-27T10:15:30"),
// que el navegador interpreta en la hora local del equipo.
export const fechaHora = (iso) => (iso ? dateTimeFmt.format(new Date(iso)) : '');

export const hoyISO = () => {
  const d = new Date();
  const pad = (x) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const METODOS_PAGO = {
  EFECTIVO: 'Efectivo',
  TARJETA: 'Tarjeta',
  TRANSFERENCIA: 'Transferencia',
};
