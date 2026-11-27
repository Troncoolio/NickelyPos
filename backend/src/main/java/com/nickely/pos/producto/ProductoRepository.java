package com.nickely.pos.producto;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;

public interface ProductoRepository extends JpaRepository<Producto, Long> {

    Optional<Producto> findByCodigoBarras(String codigoBarras);

    boolean existsByCodigoBarras(String codigoBarras);

    boolean existsByCodigoBarrasAndIdNot(String codigoBarras, Long id);

    /** Búsqueda por texto (nombre o código). Un texto vacío devuelve todo. */
    @Query("""
            select p from Producto p
            where lower(p.nombre) like lower(concat('%', :q, '%'))
               or p.codigoBarras like concat('%', :q, '%')
            order by p.nombre""")
    List<Producto> buscar(@Param("q") String q);

    @Query("""
            select p from Producto p
            where p.categoria = :categoria
              and (lower(p.nombre) like lower(concat('%', :q, '%'))
                   or p.codigoBarras like concat('%', :q, '%'))
            order by p.nombre""")
    List<Producto> buscarEnCategoria(@Param("q") String q, @Param("categoria") String categoria);

    @Query("select distinct p.categoria from Producto p order by p.categoria")
    List<String> findCategorias();

    List<Producto> findByStockLessThanEqualOrderByStockAsc(int limite);

    /**
     * Bloquea la fila (SELECT ... FOR UPDATE) mientras dura la transacción de venta,
     * para que dos cajas no vendan la misma última pieza.
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Producto p where p.id = :id")
    Optional<Producto> findByIdForUpdate(@Param("id") Long id);
}
