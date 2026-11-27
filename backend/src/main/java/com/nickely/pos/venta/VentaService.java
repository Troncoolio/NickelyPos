package com.nickely.pos.venta;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nickely.pos.common.BusinessException;
import com.nickely.pos.common.NotFoundException;
import com.nickely.pos.producto.Producto;
import com.nickely.pos.producto.ProductoRepository;
import com.nickely.pos.venta.VentaDtos.ItemRequest;
import com.nickely.pos.venta.VentaDtos.VentaRequest;
import com.nickely.pos.venta.VentaDtos.VentaResponse;

@Service
public class VentaService {

    private final VentaRepository ventas;
    private final ProductoRepository productos;

    public VentaService(VentaRepository ventas, ProductoRepository productos) {
        this.ventas = ventas;
        this.productos = productos;
    }

    /**
     * Registra la venta y descuenta el stock en una sola transacción.
     * Si cualquier producto no tiene stock suficiente, no se guarda nada.
     */
    @Transactional
    public VentaResponse registrar(VentaRequest req) {
        // Agrupa renglones repetidos y ordena por id (orden fijo de bloqueo = sin deadlocks).
        Map<Long, Integer> cantidades = new TreeMap<>();
        for (ItemRequest item : req.items()) {
            cantidades.merge(item.productoId(), item.cantidad(), Integer::sum);
        }

        Venta venta = new Venta();
        venta.setFecha(LocalDateTime.now());
        BigDecimal total = BigDecimal.ZERO;

        for (Map.Entry<Long, Integer> e : cantidades.entrySet()) {
            Producto p = productos.findByIdForUpdate(e.getKey())
                    .orElseThrow(() -> new NotFoundException("Producto " + e.getKey() + " no encontrado"));
            int cantidad = e.getValue();
            if (p.getStock() < cantidad) {
                throw new BusinessException("Stock insuficiente para \"" + p.getNombre()
                        + "\": disponible " + p.getStock() + ", solicitado " + cantidad);
            }
            p.setStock(p.getStock() - cantidad);

            BigDecimal importe = p.getPrecio().multiply(BigDecimal.valueOf(cantidad));
            VentaDetalle d = new VentaDetalle();
            d.setProductoId(p.getId());
            d.setCodigoBarras(p.getCodigoBarras());
            d.setNombreProducto(p.getNombre());
            d.setPrecioUnitario(p.getPrecio());
            d.setCantidad(cantidad);
            d.setImporte(importe);
            venta.agregarDetalle(d);
            total = total.add(importe);
        }

        MetodoPago metodo = req.metodoPago() == null ? MetodoPago.EFECTIVO : req.metodoPago();
        BigDecimal pagoCon = req.pagoCon() == null ? total : req.pagoCon();
        if (metodo != MetodoPago.EFECTIVO) {
            pagoCon = total; // tarjeta / transferencia: se cobra exacto
        }
        if (pagoCon.compareTo(total) < 0) {
            throw new BusinessException("El pago (" + pagoCon + ") es menor que el total (" + total + ")");
        }

        venta.setTotal(total);
        venta.setMetodoPago(metodo);
        venta.setPagoCon(pagoCon);
        venta.setCambio(pagoCon.subtract(total));

        return VentaResponse.from(ventas.save(venta));
    }

    @Transactional(readOnly = true)
    public VentaResponse obtener(Long id) {
        return ventas.findById(id).map(VentaResponse::from)
                .orElseThrow(() -> new NotFoundException("Venta " + id + " no encontrada"));
    }

    /** Ventas entre dos fechas (ambas inclusive). */
    @Transactional(readOnly = true)
    public List<VentaResponse> listar(LocalDate desde, LocalDate hasta) {
        if (hasta.isBefore(desde)) {
            throw new BusinessException("La fecha final es anterior a la inicial");
        }
        return ventas.findByFechaGreaterThanEqualAndFechaLessThanOrderByFechaDesc(
                        desde.atStartOfDay(), hasta.plusDays(1).atStartOfDay())
                .stream().map(VentaResponse::from).toList();
    }
}
