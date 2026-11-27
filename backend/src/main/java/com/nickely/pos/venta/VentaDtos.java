package com.nickely.pos.venta;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;

/** Objetos de entrada/salida de la API de ventas. */
public final class VentaDtos {

    private VentaDtos() {}

    public record ItemRequest(
            @NotNull(message = "productoId es obligatorio") Long productoId,
            @NotNull @Min(value = 1, message = "La cantidad mínima es 1") Integer cantidad) {}

    public record VentaRequest(
            @NotEmpty(message = "El carrito está vacío") List<@Valid ItemRequest> items,
            MetodoPago metodoPago,
            @DecimalMin(value = "0.00", message = "El pago no puede ser negativo") BigDecimal pagoCon) {}

    public record DetalleResponse(
            Long productoId,
            String codigoBarras,
            String nombre,
            BigDecimal precioUnitario,
            Integer cantidad,
            BigDecimal importe) {

        static DetalleResponse from(VentaDetalle d) {
            return new DetalleResponse(d.getProductoId(), d.getCodigoBarras(), d.getNombreProducto(),
                    d.getPrecioUnitario(), d.getCantidad(), d.getImporte());
        }
    }

    public record VentaResponse(
            Long id,
            String folio,
            LocalDateTime fecha,
            MetodoPago metodoPago,
            BigDecimal total,
            BigDecimal pagoCon,
            BigDecimal cambio,
            int articulos,
            List<DetalleResponse> detalles) {

        static VentaResponse from(Venta v) {
            List<DetalleResponse> det = v.getDetalles().stream().map(DetalleResponse::from).toList();
            int articulos = v.getDetalles().stream().mapToInt(VentaDetalle::getCantidad).sum();
            return new VentaResponse(v.getId(), String.format("V-%06d", v.getId()), v.getFecha(),
                    v.getMetodoPago(), v.getTotal(), v.getPagoCon(), v.getCambio(), articulos, det);
        }
    }
}
