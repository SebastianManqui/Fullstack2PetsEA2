import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  fetchProductos,
  fetchProductoPorId,
  getProductos,
  agregarAlCarrito
} from '../../data/dataService';
import './DetalleProducto.css';

function DetalleProducto() {
  const { codigo } = useParams();
  const navigate = useNavigate();

  const [producto, setProducto] = useState(null);
  const [relacionados, setRelacionados] = useState([]);
  const [imagenPrincipal, setImagenPrincipal] = useState('');
  const [cantidad, setCantidad] = useState(1);
  const [alerta, setAlerta] = useState('');
  const [cargando, setCargando] = useState(true);

  useEffect(() => {
    const cargarDetalle = async () => {
      try {
        setCargando(true);
        setCantidad(1);

        const lista = await fetchProductos();
        let encontrado = lista.find(
          (p) => p.codigo === codigo || String(p.id) === String(codigo)
        );

        if (encontrado?.id) {
          try {
            const detalleApi = await fetchProductoPorId(encontrado.id);
            encontrado = { ...encontrado, ...detalleApi };
          } catch (_) {
          }
        } else if (/^\d+$/.test(codigo)) {
          encontrado = await fetchProductoPorId(codigo);
        }

        if (!encontrado && lista.length > 0) {
          encontrado = lista[0];
        }

        if (encontrado) {
          setProducto(encontrado);
          setImagenPrincipal(encontrado.imagen);

          const otros = lista.filter((p) => p.codigo !== encontrado.codigo);
          const mismaCategoria = otros.filter(
            (p) => p.categoria === encontrado.categoria
          );
          const sugeridos = (mismaCategoria.length >= 4 ? mismaCategoria : otros).slice(0, 4);
          setRelacionados(sugeridos);
        }
      } catch (err) {
        const cache = getProductos();
        const fallback = cache.find((p) => p.codigo === codigo) || cache[0];
        if (fallback) {
          setProducto(fallback);
          setImagenPrincipal(fallback.imagen);
          setRelacionados(cache.filter((p) => p.codigo !== fallback.codigo).slice(0, 4));
        }
      } finally {
        setCargando(false);
      }
    };

    cargarDetalle();
  }, [codigo]);

  if (cargando) {
    return (
      <div className="detalle-estado">
        <h2>Cargando detalle del producto...</h2>
      </div>
    );
  }

  if (!producto) {
    return (
      <div className="detalle-estado">
        <h2>Producto no encontrado</h2>
        <Link to="/productos" className="detalle-btn-volver">
          Volver al catálogo
        </Link>
      </div>
    );
  }

  const maxCantidad = producto.stock > 0 ? Math.min(10, producto.stock) : 1;
  const opcionesCantidad = Array.from({ length: maxCantidad }, (_, i) => i + 1);

  const handleAgregarAlCarrito = () => {
    for (let i = 0; i < cantidad; i++) {
      agregarAlCarrito(producto);
    }

    setAlerta(`¡Se agregaron ${cantidad} unidad(es) de ${producto.nombre} al carrito!`);
    setTimeout(() => {
      setAlerta('');
    }, 3500);
  };

  const claseStock =
    producto.stock === 0 ? 'agotado' : producto.critico ? 'bajo' : 'disponible';

  return (
    <main className="detalle-page">
      <nav aria-label="breadcrumb">
        <ol className="detalle-breadcrumb">
          <li>
            <Link to="/">Home</Link>
          </li>
          <li>
            <Link to="/productos">{producto.categoria || 'Productos'}</Link>
          </li>
          <li className="activo">{producto.nombre}</li>
        </ol>
      </nav>

      {alerta && (
        <div className="detalle-alerta" role="alert">
          <span>{alerta}</span>
          <div className="detalle-alerta-acciones">
            <Link to="/carrito" className="detalle-alerta-link">
              Ver carrito
            </Link>
            <button
              type="button"
              className="detalle-alerta-cerrar"
              onClick={() => setAlerta('')}
              aria-label="Cerrar alerta"
            >
              ×
            </button>
          </div>
        </div>
      )}

      <section className="detalle-card">
        <div className="detalle-imagen-box">
          {producto.enOferta && <span className="detalle-oferta-tag">OFERTA</span>}
          <img
            src={imagenPrincipal}
            alt={producto.nombre}
            onError={(e) => {
              e.target.src = '/img/a.jpg';
            }}
          />
        </div>

        <div className="detalle-info">
          <div className="detalle-meta-top">
            <span className="detalle-categoria-badge">
              {producto.categoria || 'General'}
            </span>
            {producto.codigo && (
              <span className="detalle-codigo">Cód: {producto.codigo}</span>
            )}
          </div>

          <h1 className="detalle-titulo">{producto.nombre}</h1>

          <div className="detalle-precio-box">
            <span className="detalle-precio">
              ${(producto.precio || 0).toLocaleString('es-CL')} CLP
            </span>
            {producto.enOferta && producto.precioOriginal && (
              <span className="detalle-precio-original">
                ${producto.precioOriginal.toLocaleString('es-CL')} CLP
              </span>
            )}
          </div>

          {typeof producto.stock === 'number' && (
            <span className={`detalle-stock ${claseStock}`}>
              {producto.stock === 0
                ? 'Sin stock disponible'
                : `Stock disponible: ${producto.stock} unidades`}
            </span>
          )}

          <p className="detalle-descripcion">{producto.descripcion}</p>

          <div className="detalle-acciones">
            <div className="detalle-cantidad">
              <label htmlFor="cantidad">Cantidad:</label>
              <select
                id="cantidad"
                value={cantidad}
                disabled={producto.stock === 0}
                onChange={(e) => setCantidad(Number(e.target.value))}
              >
                {opcionesCantidad.map((num) => (
                  <option key={num} value={num}>
                    {num}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className="btn-agregar-detalle"
              disabled={producto.stock === 0}
              onClick={handleAgregarAlCarrito}
            >
              {producto.stock === 0 ? 'Sin stock' : '🛒 Añadir al carrito'}
            </button>
          </div>
        </div>
      </section>

      {relacionados.length > 0 && (
        <section className="relacionados-section">
          <h2 className="relacionados-titulo">Productos Relacionados</h2>
          <div className="relacionados-grid">
            {relacionados.map((rel) => (
              <article
                className="relacionado-card"
                key={rel.codigo || rel.id}
                onClick={() => navigate(`/producto/${rel.codigo}`)}
              >
                <div className="relacionado-img-wrap">
                  <img
                    src={rel.imagen}
                    alt={rel.nombre}
                    onError={(e) => {
                      e.target.src = '/img/a.jpg';
                    }}
                  />
                </div>
                <h3 className="relacionado-nombre">{rel.nombre}</h3>
                <p className="relacionado-precio">
                  ${(rel.precio || 0).toLocaleString('es-CL')} CLP
                </p>
                <button type="button" className="relacionado-btn">
                  Ver detalle
                </button>
              </article>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

export default DetalleProducto;