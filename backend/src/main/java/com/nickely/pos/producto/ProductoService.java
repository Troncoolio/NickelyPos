package com.nickely.pos.producto;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.nickely.pos.common.BusinessException;
import com.nickely.pos.common.NotFoundException;

@Service
public class ProductoService {

    private final ProductoRepository repo;

    public ProductoService(ProductoRepository repo) {
        this.repo = repo;
    }

    @Transactional(readOnly = true)
    public List<Producto> listar(String q, String categoria) {
        String texto = q == null ? "" : q.trim();
        if (categoria == null || categoria.isBlank()) {
            return repo.buscar(texto);
        }
        return repo.buscarEnCategoria(texto, categoria.trim());
    }

    @Transactional(readOnly = true)
    public Producto obtener(Long id) {
        return repo.findById(id)
                .orElseThrow(() -> new NotFoundException("Producto " + id + " no encontrado"));
    }

    @Transactional(readOnly = true)
    public Producto obtenerPorCodigo(String codigo) {
        return repo.findByCodigoBarras(codigo.trim())
                .orElseThrow(() -> new NotFoundException("No existe un producto con código " + codigo));
    }

    @Transactional(readOnly = true)
    public List<String> categorias() {
        return repo.findCategorias();
    }

    @Transactional(readOnly = true)
    public List<Producto> stockBajo(int limite) {
        return repo.findByStockLessThanEqualOrderByStockAsc(limite);
    }

    @Transactional
    public Producto crear(ProductoRequest req) {
        String codigo = req.codigoBarras().trim();
        if (repo.existsByCodigoBarras(codigo)) {
            throw new BusinessException("Ya existe un producto con el código " + codigo);
        }
        Producto p = new Producto();
        aplicar(p, req);
        return repo.save(p);
    }

    @Transactional
    public Producto actualizar(Long id, ProductoRequest req) {
        Producto p = obtener(id);
        String codigo = req.codigoBarras().trim();
        if (repo.existsByCodigoBarrasAndIdNot(codigo, id)) {
            throw new BusinessException("Ya existe otro producto con el código " + codigo);
        }
        aplicar(p, req);
        return p;
    }

    /** Entrada de mercancía (cantidad positiva) o ajuste/merma (negativa). */
    @Transactional
    public Producto ajustarStock(Long id, int cantidad) {
        Producto p = repo.findByIdForUpdate(id)
                .orElseThrow(() -> new NotFoundException("Producto " + id + " no encontrado"));
        int nuevo = p.getStock() + cantidad;
        if (nuevo < 0) {
            throw new BusinessException("El ajuste dejaría el stock en negativo (" + nuevo + ")");
        }
        p.setStock(nuevo);
        return p;
    }

    @Transactional
    public void eliminar(Long id) {
        if (!repo.existsById(id)) {
            throw new NotFoundException("Producto " + id + " no encontrado");
        }
        // Las ventas históricas conservan nombre/código/precio (ver venta_detalle).
        repo.deleteById(id);
    }

    private static void aplicar(Producto p, ProductoRequest req) {
        p.setCodigoBarras(req.codigoBarras().trim());
        p.setNombre(req.nombre().trim());
        p.setPrecio(req.precio());
        p.setStock(req.stock());
        p.setCategoria(req.categoria().trim());
    }
}
