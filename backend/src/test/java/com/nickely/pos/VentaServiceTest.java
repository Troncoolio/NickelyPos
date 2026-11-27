package com.nickely.pos;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.nickely.pos.common.BusinessException;
import com.nickely.pos.producto.Producto;
import com.nickely.pos.producto.ProductoRepository;
import com.nickely.pos.venta.MetodoPago;
import com.nickely.pos.venta.Venta;
import com.nickely.pos.venta.VentaDtos.ItemRequest;
import com.nickely.pos.venta.VentaDtos.VentaRequest;
import com.nickely.pos.venta.VentaDtos.VentaResponse;
import com.nickely.pos.venta.VentaRepository;
import com.nickely.pos.venta.VentaService;

/** Pruebas de la lógica de venta sin necesidad de PostgreSQL. */
@ExtendWith(MockitoExtension.class)
class VentaServiceTest {

    @Mock VentaRepository ventas;
    @Mock ProductoRepository productos;
    @InjectMocks VentaService service;

    Producto cuaderno;

    @BeforeEach
    void setUp() {
        cuaderno = new Producto();
        cuaderno.setId(1L);
        cuaderno.setCodigoBarras("750100000001");
        cuaderno.setNombre("Cuaderno profesional");
        cuaderno.setPrecio(new BigDecimal("45.50"));
        cuaderno.setStock(10);
        cuaderno.setCategoria("Cuadernos");
    }

    @Test
    void registraVentaYDescuentaStock() {
        when(productos.findByIdForUpdate(1L)).thenReturn(Optional.of(cuaderno));
        when(ventas.save(any(Venta.class))).thenAnswer(inv -> {
            Venta v = inv.getArgument(0);
            var f = Venta.class.getDeclaredField("id");
            f.setAccessible(true);
            f.set(v, 7L);
            return v;
        });

        // Dos renglones del mismo producto se agrupan en uno.
        VentaResponse r = service.registrar(new VentaRequest(
                List.of(new ItemRequest(1L, 2), new ItemRequest(1L, 1)),
                MetodoPago.EFECTIVO, new BigDecimal("200")));

        assertThat(cuaderno.getStock()).isEqualTo(7);
        assertThat(r.total()).isEqualByComparingTo("136.50");
        assertThat(r.cambio()).isEqualByComparingTo("63.50");
        assertThat(r.folio()).isEqualTo("V-000007");
        assertThat(r.detalles()).hasSize(1);
        assertThat(r.articulos()).isEqualTo(3);
    }

    @Test
    void rechazaVentaSinStockSuficiente() {
        when(productos.findByIdForUpdate(1L)).thenReturn(Optional.of(cuaderno));

        assertThatThrownBy(() -> service.registrar(new VentaRequest(
                List.of(new ItemRequest(1L, 11)), MetodoPago.EFECTIVO, null)))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("Stock insuficiente");

        assertThat(cuaderno.getStock()).isEqualTo(10);
        verify(ventas, never()).save(any());
    }

    @Test
    void rechazaPagoEnEfectivoMenorAlTotal() {
        when(productos.findByIdForUpdate(1L)).thenReturn(Optional.of(cuaderno));

        assertThatThrownBy(() -> service.registrar(new VentaRequest(
                List.of(new ItemRequest(1L, 1)), MetodoPago.EFECTIVO, new BigDecimal("10"))))
                .isInstanceOf(BusinessException.class)
                .hasMessageContaining("menor que el total");
        verify(ventas, never()).save(any());
    }
}
