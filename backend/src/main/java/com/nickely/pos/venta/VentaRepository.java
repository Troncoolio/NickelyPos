package com.nickely.pos.venta;

import java.time.LocalDateTime;
import java.util.List;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VentaRepository extends JpaRepository<Venta, Long> {

    @EntityGraph(attributePaths = "detalles")
    List<Venta> findByFechaGreaterThanEqualAndFechaLessThanOrderByFechaDesc(LocalDateTime desde,
                                                                           LocalDateTime hasta);
}
