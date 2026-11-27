// Cliente HTTP de la API REST de Spring Boot.
const BASE = import.meta.env.VITE_API_URL || 'http://localhost:8080/api';

async function request(path, options = {}) {
  let res;
  try {
    res = await fetch(BASE + path, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
  } catch {
    throw new Error('No se pudo conectar con el servidor. ¿Está encendido el backend?');
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.mensaje || `Error ${res.status}`);
    err.status = res.status;
    err.errores = data?.errores || {};
    throw err;
  }
  return data;
}

const qs = (params) => {
  const s = new URLSearchParams(
    Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''),
  ).toString();
  return s ? `?${s}` : '';
};

const json = (method, body) => ({ method, body: JSON.stringify(body) });

export const api = {
  productos: {
    listar: (q, categoria) => request(`/productos${qs({ q, categoria })}`),
    porCodigo: (codigo) => request(`/productos/codigo/${encodeURIComponent(codigo)}`),
    categorias: () => request('/productos/categorias'),
    crear: (p) => request('/productos', json('POST', p)),
    actualizar: (id, p) => request(`/productos/${id}`, json('PUT', p)),
    ajustarStock: (id, cantidad) => request(`/productos/${id}/stock`, json('POST', { cantidad })),
    eliminar: (id) => request(`/productos/${id}`, { method: 'DELETE' }),
  },
  ventas: {
    registrar: (venta) => request('/ventas', json('POST', venta)),
    obtener: (id) => request(`/ventas/${id}`),
    listar: (desde, hasta) => request(`/ventas${qs({ desde, hasta })}`),
  },
};
