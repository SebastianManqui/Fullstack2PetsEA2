import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  fetchProductos,
  obtenerUsuarioSesion,
  logoutUsuario,
  obtenerTodasLasVentas
} from '../../data/dataService';
import './Admin.css';

const API_USUARIOS =
  process.env.REACT_APP_API_USUARIOS ||
  process.env.REACT_APP_API_URL ||
  'http://localhost:8081/api/v1';

const API_PRODUCTOS =
  process.env.REACT_APP_API_PRODUCTOS ||
  process.env.REACT_APP_API_URL ||
  'http://localhost:8082/api/v1';

function Admin() {
  const navigate = useNavigate();
  const usuarioSesion = obtenerUsuarioSesion();
  const rolActual = (usuarioSesion?.rol || '').toUpperCase();
  const esAdmin = rolActual === 'ADMIN';

  const [tabActiva, setTabActiva] = useState(esAdmin ? 'dashboard' : 'ordenes');
  const [alerta, setAlerta] = useState({ tipo: '', texto: '' });

  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [ordenes, setOrdenes] = useState([]);

  const [boletaSeleccionada, setBoletaSeleccionada] = useState(null);
  const [historialUsuario, setHistorialUsuario] = useState(null);

  const [formProducto, setFormProducto] = useState(null);
  const [formCategoria, setFormCategoria] = useState(null);
  const [formUsuario, setFormUsuario] = useState(null);

  const [perfilAdmin, setPerfilAdmin] = useState({
    nombre: `${usuarioSesion?.nombre || 'Admin'} ${usuarioSesion?.apellidos || ''}`.trim(),
    correo: usuarioSesion?.correo || 'admin@duoc.cl',
    rol: rolActual || 'ADMIN'
  });

  const getToken = () =>
    localStorage.getItem('pets_access_token') ||
    localStorage.getItem('pets_token') ||
    localStorage.getItem('accessToken') ||
    usuarioSesion?.accessToken ||
    usuarioSesion?.token ||
    '';

  const authHeaders = useCallback(() => ({
    'Content-Type': 'application/json',
    Authorization: `Bearer ${getToken()}`
  }), []);

  const mostrarAviso = (tipo, texto) => {
    setAlerta({ tipo, texto });
    setTimeout(() => setAlerta({ tipo: '', texto: '' }), 4000);
  };

  const cargarTodo = useCallback(async () => {
    try {
      // 1. Productos desde ms-productos (:8082)
      const prodsData = await fetchProductos();
      setProductos(prodsData);

      // 2. Categorías desde ms-productos (:8082)
      const respCat = await fetch(`${API_PRODUCTOS}/categorias`);
      if (respCat.ok) {
        const dataCat = await respCat.json();
        setCategorias(Array.isArray(dataCat) ? dataCat : dataCat.content || []);
      }

      // 3. Ventas / Boletas desde ms-ventas (:8083)
      try {
        const dataBol = await obtenerTodasLasVentas();
        const listaBol = Array.isArray(dataBol) ? dataBol : dataBol?.content || [];
        const normalizadas = listaBol.map((b) => ({
          id: b.numero || b.numeroBoleta || b.codigoOrden || `BOLETA-${b.id}`,
          idNumerico: b.id,
          cliente:
            `${b.clienteNombre || ''} ${b.clienteApellidos || ''}`.trim() ||
            b.clienteCorreo ||
            'Cliente',
          correo: b.clienteCorreo || '',
          fecha: (b.fecha || b.fechaCreacion || b.fechaVenta)
            ? String(b.fecha || b.fechaCreacion || b.fechaVenta).slice(0, 10)
            : '',
          total: b.total ?? 0,
          estado: b.estado || 'PAGADA',
          direccion: [b.calle, b.comuna, b.region].filter(Boolean).join(', '),
          items: (b.detalles || b.items || []).map((d) => ({
            nombre: d.productoNombre || d.producto?.nombre || 'Producto',
            cant: d.cantidad || 1,
            precio: d.precioUnitario ?? d.subtotal ?? 0
          }))
        }));
        setOrdenes(normalizadas);
      } catch (errVentas) {
        console.error('Error al cargar ventas:', errVentas);
      }

      // 4. Usuarios desde ms-usuarios (:8081) (solo ADMIN)
      if (esAdmin) {
        const respUsr = await fetch(`${API_USUARIOS}/usuarios`, { headers: authHeaders() });
        if (respUsr.ok) {
          const dataUsr = await respUsr.json();
          setUsuarios(Array.isArray(dataUsr) ? dataUsr : dataUsr.content || []);
        }
      }
    } catch (err) {
      mostrarAviso('danger', 'Error al sincronizar datos con los microservicios.');
    }
  }, [authHeaders, esAdmin]);

  useEffect(() => {
    cargarTodo();
  }, [cargarTodo]);

  const categoriasResumen = categorias.map((cat) => ({
    ...cat,
    cantidad: productos.filter(
      (p) => (p.categoria || '').toLowerCase() === (cat.nombre || '').toLowerCase()
    ).length
  }));

  const productosCriticos = productos.filter(
    (p) => (p.stock ?? 0) <= (p.stockCritico ?? 5)
  );

  const ventasTotales = ordenes.reduce((sum, o) => sum + (o.total || 0), 0);

  // ---------- CRUD Productos (ms-productos :8082) ----------
  const guardarProducto = async (e) => {
    e.preventDefault();
    if (!esAdmin) return;

    const d = formProducto.datos;
    const payload = {
      codigo: d.codigo,
      nombre: d.nombre,
      categoriaId: Number(d.categoriaId),
      precio: Number(d.precio),
      precioOferta: d.precioOferta ? Number(d.precioOferta) : null,
      stock: Number(d.stock),
      stockCritico: Number(d.stockCritico || 5),
      descripcion: d.descripcion || 'Producto disponible en tienda PETS.',
      imagenUrl: d.imagen || '/img/image1.jpg'
    };

    try {
      const url =
        formProducto.modo === 'crear'
          ? `${API_PRODUCTOS}/productos`
          : `${API_PRODUCTOS}/productos/${d.id}`;
      const method = formProducto.modo === 'crear' ? 'POST' : 'PUT';

      const resp = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(payload)
      });

      if (!resp.ok) {
        const errData = await resp.json().catch(() => ({}));
        throw new Error(errData.mensaje || errData.message || 'Error al guardar el producto.');
      }

      setFormProducto(null);
      mostrarAviso('success', 'Producto guardado correctamente.');
      cargarTodo();
    } catch (err) {
      mostrarAviso('danger', err.message);
    }
  };

  const eliminarProducto = async (prod) => {
    if (!esAdmin || !window.confirm(`¿Eliminar "${prod.nombre}"?`)) return;
    try {
      const resp = await fetch(`${API_PRODUCTOS}/productos/${prod.id}`, {
        method: 'DELETE',
        headers: authHeaders()
      });
      if (!resp.ok) throw new Error('No se pudo eliminar el producto.');
      mostrarAviso('success', 'Producto eliminado.');
      cargarTodo();
    } catch (err) {
      mostrarAviso('danger', err.message);
    }
  };

  // ---------- CRUD Categorías (ms-productos :8082) ----------
  const guardarCategoria = async (e) => {
    e.preventDefault();
    if (!esAdmin) return;

    const d = formCategoria.datos;
    try {
      const url =
        formCategoria.modo === 'crear'
          ? `${API_PRODUCTOS}/categorias`
          : `${API_PRODUCTOS}/categorias/${d.id}`;
      const method = formCategoria.modo === 'crear' ? 'POST' : 'PUT';

      const resp = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify({
          nombre: d.nombre,
          descripcion: d.descripcion || `Productos de ${d.nombre}`,
          color: d.color || '#0083b0'
        })
      });

      if (!resp.ok) throw new Error('Error al guardar la categoría.');
      setFormCategoria(null);
      mostrarAviso('success', 'Categoría guardada correctamente.');
      cargarTodo();
    } catch (err) {
      mostrarAviso('danger', err.message);
    }
  };

  // ---------- CRUD Usuarios (ms-usuarios :8081) ----------
  const guardarUsuario = async (e) => {
    e.preventDefault();
    if (!esAdmin) return;

    const d = formUsuario.datos;
    try {
      const url =
        formUsuario.modo === 'crear'
          ? `${API_USUARIOS}/usuarios`
          : `${API_USUARIOS}/usuarios/${d.id}`;
      const method = formUsuario.modo === 'crear' ? 'POST' : 'PUT';

      const bodyData = {
        run: d.run,
        nombre: d.nombre,
        apellidos: d.apellidos || '',
        correo: d.correo,
        rol: (d.rol || 'CLIENTE').toUpperCase(),
        region: d.region || 'Región Metropolitana de Santiago',
        comuna: d.comuna || 'Santiago',
        direccion: d.direccion || 'Santiago'
      };
      if (d.password) bodyData.password = d.password;

      const resp = await fetch(url, {
        method,
        headers: authHeaders(),
        body: JSON.stringify(bodyData)
      });

      if (!resp.ok) throw new Error('Error al guardar el usuario.');
      setFormUsuario(null);
      mostrarAviso('success', 'Usuario actualizado correctamente.');
      cargarTodo();
    } catch (err) {
      mostrarAviso('danger', err.message);
    }
  };

  const handleCerrarSesion = () => {
    if (typeof logoutUsuario === 'function') logoutUsuario();
    localStorage.removeItem('pets_usuario');
    localStorage.removeItem('pets_token');
    localStorage.removeItem('pets_access_token');
    localStorage.removeItem('pets_refresh_token');
    localStorage.removeItem('usuario');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    navigate('/login');
  };

  return (
    <div className="admin-wrapper">
      <header className="admin-top-bar">
        <span>PETS Admin Panel</span>
        <span>
          👤 {perfilAdmin.nombre} ({rolActual})
        </span>
      </header>

      <div className="admin-layout">
        <aside className="admin-sidebar">
          <ul className="sidebar-nav">
            {esAdmin && (
              <li>
                <button
                  className={`sidebar-nav-item ${tabActiva === 'dashboard' ? 'active' : ''}`}
                  onClick={() => setTabActiva('dashboard')}
                >
                  Dashboard
                </button>
              </li>
            )}
            <li>
              <button
                className={`sidebar-nav-item ${tabActiva === 'ordenes' ? 'active' : ''}`}
                onClick={() => setTabActiva('ordenes')}
              >
                Ordenes / Boletas
              </button>
            </li>
            <li>
              <button
                className={`sidebar-nav-item ${tabActiva === 'productos' || tabActiva === 'criticos' ? 'active' : ''}`}
                onClick={() => setTabActiva('productos')}
              >
                Productos
              </button>
            </li>
            {esAdmin && (
              <>
                <li>
                  <button
                    className={`sidebar-nav-item ${tabActiva === 'categorias' ? 'active' : ''}`}
                    onClick={() => setTabActiva('categorias')}
                  >
                    Categorías
                  </button>
                </li>
                <li>
                  <button
                    className={`sidebar-nav-item ${tabActiva === 'usuarios' ? 'active' : ''}`}
                    onClick={() => setTabActiva('usuarios')}
                  >
                    Usuarios
                  </button>
                </li>
                <li>
                  <button
                    className={`sidebar-nav-item ${tabActiva === 'reportes' ? 'active' : ''}`}
                    onClick={() => setTabActiva('reportes')}
                  >
                    Reportes
                  </button>
                </li>
                <li>
                  <button
                    className={`sidebar-nav-item ${tabActiva === 'perfil' ? 'active' : ''}`}
                    onClick={() => setTabActiva('perfil')}
                  >
                    Perfil
                  </button>
                </li>
              </>
            )}
          </ul>

          <div className="sidebar-footer-actions">
            <button className="btn-sidebar-store" onClick={() => navigate('/')}>
              Tienda
            </button>
            <button className="btn-sidebar-logout" onClick={handleCerrarSesion}>
              Cerrar Sesion
            </button>
          </div>
        </aside>

        <main className="admin-main">
          {alerta.texto && (
            <div className={`alert alert-${alerta.tipo} mb-3`} role="alert">
              {alerta.texto}
            </div>
          )}

          {tabActiva === 'dashboard' && esAdmin && (
            <div>
              <div className="page-header">
                <h1>Dashboard</h1>
                <p>Resumen general de las actividades y estado del sistema PETS</p>
              </div>

              <div className="kpi-grid">
                <div className="kpi-card blue" onClick={() => setTabActiva('ordenes')} style={{ cursor: 'pointer' }}>
                  <div>
                    <div className="kpi-title">Compras / Ordenes</div>
                    <div className="kpi-value">{ordenes.length}</div>
                    <div className="kpi-subtext">Ordenes registradas en MySQL</div>
                  </div>
                  <div style={{ fontSize: '36px' }}>🛒</div>
                </div>

                <div className="kpi-card green" onClick={() => setTabActiva('productos')} style={{ cursor: 'pointer' }}>
                  <div>
                    <div className="kpi-title">Productos</div>
                    <div className="kpi-value">{productos.length}</div>
                    <div className="kpi-subtext">Stock Critico: {productosCriticos.length}</div>
                  </div>
                  <div style={{ fontSize: '36px' }}>📦</div>
                </div>

                <div className="kpi-card yellow" onClick={() => setTabActiva('usuarios')} style={{ cursor: 'pointer' }}>
                  <div>
                    <div className="kpi-title">Usuarios</div>
                    <div className="kpi-value">{usuarios.length}</div>
                    <div className="kpi-subtext">Usuarios registrados</div>
                  </div>
                  <div style={{ fontSize: '36px' }}>👥</div>
                </div>
              </div>

              <div className="features-grid">
                <div className="feature-card" onClick={() => setTabActiva('ordenes')}>
                  <div style={{ fontSize: '30px', marginBottom: '8px' }}>🧾</div>
                  <div className="feature-title">Ordenes / Boletas</div>
                  <div className="feature-desc">Ver boletas emitidas y detalle de compras</div>
                </div>

                <div className="feature-card" onClick={() => setTabActiva('productos')}>
                  <div style={{ fontSize: '30px', marginBottom: '8px' }}>📦</div>
                  <div className="feature-title">Productos</div>
                  <div className="feature-desc">Crear, editar e inventario general</div>
                </div>

                <div className="feature-card" onClick={() => setTabActiva('criticos')}>
                  <div style={{ fontSize: '30px', marginBottom: '8px' }}>⚠️</div>
                  <div className="feature-title">Productos Criticos</div>
                  <div className="feature-desc">Listado de productos con bajo stock</div>
                </div>

                <div className="feature-card" onClick={() => setTabActiva('categorias')}>
                  <div style={{ fontSize: '30px', marginBottom: '8px' }}>🏷️</div>
                  <div className="feature-title">Categorias</div>
                  <div className="feature-desc">Mantenimiento de categorias del sistema</div>
                </div>

                <div className="feature-card" onClick={() => setTabActiva('usuarios')}>
                  <div style={{ fontSize: '30px', marginBottom: '8px' }}>👤</div>
                  <div className="feature-title">Usuarios</div>
                  <div className="feature-desc">Gestion de usuarios e historial de compras</div>
                </div>

                <div className="feature-card" onClick={() => setTabActiva('reportes')}>
                  <div style={{ fontSize: '30px', marginBottom: '8px' }}>📊</div>
                  <div className="feature-title">Reportes</div>
                  <div className="feature-desc">Informes del sistema</div>
                </div>
              </div>
            </div>
          )}

          {tabActiva === 'ordenes' && (
            <div className="card-table-container">
              <h2>Ordenes y Boletas</h2>
              <div className="tabla-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>N° Boleta</th>
                      <th>Cliente</th>
                      <th>Fecha</th>
                      <th>Total</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ordenes.length === 0 ? (
                      <tr>
                        <td colSpan="6" className="text-center text-muted py-3">
                          No hay órdenes o boletas registradas.
                        </td>
                      </tr>
                    ) : (
                      ordenes.map((o) => (
                        <tr key={o.id}>
                          <td><strong>{o.id}</strong></td>
                          <td>{o.cliente}</td>
                          <td>{o.fecha}</td>
                          <td>${(o.total || 0).toLocaleString()} CLP</td>
                          <td><span className="badge bg-success">{o.estado}</span></td>
                          <td>
                            <button className="btn btn-sm btn-outline-primary" onClick={() => setBoletaSeleccionada(o)}>
                              Ver Boleta
                            </button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {(tabActiva === 'productos' || tabActiva === 'criticos') && (
            <div className="card-table-container">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2>{tabActiva === 'criticos' ? 'Productos con Stock Crítico' : 'Gestion de Productos'}</h2>
                {esAdmin && (
                  <div>
                    <button
                      className="btn btn-sm btn-outline-secondary me-2"
                      onClick={() => setTabActiva(tabActiva === 'criticos' ? 'productos' : 'criticos')}
                    >
                      {tabActiva === 'criticos' ? 'Ver Todos los Productos' : 'Ver Stock Crítico'}
                    </button>
                    <button
                      className="btn btn-sm btn-primary"
                      onClick={() =>
                        setFormProducto({
                          modo: 'crear',
                          datos: {
                            codigo: `PET-0${productos.length + 1}`,
                            nombre: '',
                            precio: 15000,
                            precioOferta: '',
                            categoriaId: categorias[0]?.id || 1,
                            stock: 10,
                            stockCritico: 5,
                            descripcion: '',
                            imagen: '/img/image1.jpg'
                          }
                        })
                      }
                    >
                      + Nuevo Producto
                    </button>
                  </div>
                )}
              </div>

              <div className="tabla-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Imagen</th>
                      <th>Código</th>
                      <th>Nombre</th>
                      <th>Precio</th>
                      <th>Categoria</th>
                      <th>Stock</th>
                      {esAdmin && <th>Acciones</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {(tabActiva === 'criticos' ? productosCriticos : productos).map((p) => {
                      const catObj = categorias.find(
                        (c) => (c.nombre || '').toLowerCase() === (p.categoria || '').toLowerCase()
                      );
                      return (
                        <tr key={p.id || p.codigo}>
                          <td>
                            <img
                              src={p.imagen}
                              alt={p.nombre}
                              style={{ width: '36px', height: '36px', objectFit: 'contain' }}
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src = '/img/image1.jpg';
                              }}
                            />
                          </td>
                          <td>{p.codigo}</td>
                          <td><strong>{p.nombre}</strong></td>
                          <td>${(p.precio || 0).toLocaleString()} CLP</td>
                          <td>{p.categoria}</td>
                          <td>
                            <span className={`badge ${p.stock <= (p.stockCritico ?? 5) ? 'bg-danger' : 'bg-success'}`}>
                              {p.stock} un.
                            </span>
                          </td>
                          {esAdmin && (
                            <td>
                              <button
                                className="btn btn-sm btn-warning text-white me-2"
                                onClick={() =>
                                  setFormProducto({
                                    modo: 'editar',
                                    datos: {
                                      ...p,
                                      precio: p.precioOriginal || p.precio,
                                      precioOferta: p.precioOferta || '',
                                      categoriaId: p.categoriaId || catObj?.id || 1
                                    }
                                  })
                                }
                              >
                                Editar
                              </button>
                              <button
                                className="btn btn-sm btn-danger"
                                onClick={() => eliminarProducto(p)}
                              >
                                Eliminar
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tabActiva === 'categorias' && esAdmin && (
            <div className="card-table-container">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2>Gestión de Categorias</h2>
                <button
                  className="btn btn-sm btn-primary"
                  onClick={() => setFormCategoria({ modo: 'crear', datos: { nombre: '', descripcion: '', color: '#0083b0' } })}
                >
                  + Nueva Categoria
                </button>
              </div>

              <div className="tabla-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nombre de Categoria</th>
                      <th>Total Productos</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {categoriasResumen.map((cat) => (
                      <tr key={cat.id || cat.nombre}>
                        <td><strong>{cat.nombre}</strong></td>
                        <td>{cat.cantidad} productos registrados</td>
                        <td><span style={{ color: '#198754', fontWeight: 'bold' }}>Activa</span></td>
                        <td>
                          <button
                            className="btn btn-sm btn-warning text-white"
                            onClick={() => setFormCategoria({ modo: 'editar', datos: { ...cat } })}
                          >
                            Editar Categoría
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tabActiva === 'usuarios' && esAdmin && (
            <div className="card-table-container">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h2>Listado de Usuarios</h2>
                <button
                  className="btn btn-sm btn-primary"
                  onClick={() =>
                    setFormUsuario({
                      modo: 'crear',
                      datos: { run: '', nombre: '', apellidos: '', correo: '', password: '', rol: 'CLIENTE' }
                    })
                  }
                >
                  + Nuevo Usuario
                </button>
              </div>

              <div className="tabla-responsive">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Nombre</th>
                      <th>Correo</th>
                      <th>RUN</th>
                      <th>Rol</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usuarios.map((u) => (
                      <tr key={u.id || u.run}>
                        <td><strong>{u.nombre} {u.apellidos}</strong></td>
                        <td>{u.correo}</td>
                        <td>{u.run}</td>
                        <td><span className="badge bg-secondary">{u.rol}</span></td>
                        <td>
                          <button
                            className="btn btn-sm btn-warning text-white me-2"
                            onClick={() => setFormUsuario({ modo: 'editar', datos: { ...u, password: '' } })}
                          >
                            Editar
                          </button>
                          <button
                            className="btn btn-sm btn-info text-white"
                            onClick={() => setHistorialUsuario(u)}
                          >
                            Historial Compras
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {tabActiva === 'reportes' && esAdmin && (
            <div className="card-table-container">
              <h2>Modulo de Reportes de Gestion</h2>
              <p className="text-muted">Estadisticas en tiempo real desde la base de datos</p>
              <div className="row g-3 mt-2">
                <div className="col-md-6">
                  <div className="p-3 border rounded bg-light">
                    <h5>Ventas Totales Registradas</h5>
                    <p className="fs-4 text-success fw-bold">${ventasTotales.toLocaleString()} CLP</p>
                    <small>Calculado desde {ordenes.length} boleta(s) registrada(s)</small>
                  </div>
                </div>
                <div className="col-md-6">
                  <div className="p-3 border rounded bg-light">
                    <h5>Resumen de Inventario</h5>
                    <p className="mb-1">Total de productos: <strong>{productos.length}</strong></p>
                    <p className="mb-0 text-danger">Productos en nivel critico: <strong>{productosCriticos.length}</strong></p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {tabActiva === 'perfil' && esAdmin && (
            <div className="card-table-container" style={{ maxWidth: '600px' }}>
              <h2>Perfil de Sesión Activa</h2>
              <form onSubmit={(e) => { e.preventDefault(); mostrarAviso('success', 'Datos de vista actualizados'); }}>
                <div className="mb-3">
                  <label className="form-label">Nombre</label>
                  <input className="form-control" value={perfilAdmin.nombre} onChange={(e) => setPerfilAdmin({ ...perfilAdmin, nombre: e.target.value })} />
                </div>
                <div className="mb-3">
                  <label className="form-label">Correo Electronico</label>
                  <input className="form-control" value={perfilAdmin.correo} disabled />
                </div>
                <div className="mb-3">
                  <label className="form-label">Rol en Sistema</label>
                  <input className="form-control" value={perfilAdmin.rol} disabled />
                </div>
                <button type="submit" className="btn btn-success">Guardar Cambios</button>
              </form>
            </div>
          )}

          {/* Modal Ver Boleta */}
          {boletaSeleccionada && (
            <div className="modal show d-block">
              <div className="modal-dialog">
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">Detalle de Boleta: {boletaSeleccionada.id}</h5>
                    <button type="button" className="btn-close" onClick={() => setBoletaSeleccionada(null)}></button>
                  </div>
                  <div className="modal-body">
                    <p><strong>Cliente:</strong> {boletaSeleccionada.cliente}</p>
                    <p><strong>Correo:</strong> {boletaSeleccionada.correo}</p>
                    {boletaSeleccionada.direccion && <p><strong>Dirección:</strong> {boletaSeleccionada.direccion}</p>}
                    <p><strong>Fecha:</strong> {boletaSeleccionada.fecha}</p>
                    <hr />
                    <h6>Items Comprados:</h6>
                    <ul>
                      {boletaSeleccionada.items.map((it, i) => (
                        <li key={i}>{it.cant}x {it.nombre} - ${(it.precio || 0).toLocaleString()} CLP</li>
                      ))}
                    </ul>
                    <h5 className="text-end mt-3">Total: ${(boletaSeleccionada.total || 0).toLocaleString()} CLP</h5>
                  </div>
                  <div className="modal-footer">
                    <button className="btn btn-secondary" onClick={() => setBoletaSeleccionada(null)}>Cerrar</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Modal Historial Usuario */}
          {historialUsuario && (
            <div className="modal show d-block">
              <div className="modal-dialog">
                <div className="modal-content">
                  <div className="modal-header">
                    <h5 className="modal-title">Historial de Compras: {historialUsuario.nombre}</h5>
                    <button type="button" className="btn-close" onClick={() => setHistorialUsuario(null)}></button>
                  </div>
                  <div className="modal-body">
                    {ordenes.filter((o) => o.correo === historialUsuario.correo).length > 0 ? (
                      ordenes
                        .filter((o) => o.correo === historialUsuario.correo)
                        .map((o) => (
                          <div key={o.id} className="border p-2 mb-2 rounded">
                            <strong>Boleta {o.id}</strong> - {o.fecha}<br />
                            Total: ${(o.total || 0).toLocaleString()} CLP ({o.estado})
                          </div>
                        ))
                    ) : (
                      <p className="text-muted">Este usuario no registra compras anteriormente</p>
                    )}
                  </div>
                  <div className="modal-footer">
                    <button className="btn btn-secondary" onClick={() => setHistorialUsuario(null)}>Cerrar</button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Modal Producto */}
          {formProducto && (
            <div className="modal show d-block">
              <div className="modal-dialog">
                <div className="modal-content">
                  <form onSubmit={guardarProducto}>
                    <div className="modal-header">
                      <h5 className="modal-title">{formProducto.modo === 'crear' ? 'Nuevo Producto' : 'Editar Producto'}</h5>
                      <button type="button" className="btn-close" onClick={() => setFormProducto(null)}></button>
                    </div>
                    <div className="modal-body">
                      <div className="mb-2">
                        <label className="form-label">Código</label>
                        <input
                          className="form-control"
                          required
                          value={formProducto.datos.codigo}
                          onChange={(e) => setFormProducto({ ...formProducto, datos: { ...formProducto.datos, codigo: e.target.value } })}
                        />
                      </div>
                      <div className="mb-2">
                        <label className="form-label">Nombre</label>
                        <input
                          className="form-control"
                          required
                          value={formProducto.datos.nombre}
                          onChange={(e) => setFormProducto({ ...formProducto, datos: { ...formProducto.datos, nombre: e.target.value } })}
                        />
                      </div>
                      <div className="mb-2">
                        <label className="form-label">Categoría</label>
                        <select
                          className="form-select"
                          value={formProducto.datos.categoriaId}
                          onChange={(e) => setFormProducto({ ...formProducto, datos: { ...formProducto.datos, categoriaId: e.target.value } })}
                        >
                          {categorias.map((c) => (
                            <option key={c.id} value={c.id}>{c.nombre}</option>
                          ))}
                        </select>
                      </div>
                      <div className="row g-2 mb-2">
                        <div className="col">
                          <label className="form-label">Precio normal</label>
                          <input
                            type="number"
                            className="form-control"
                            required
                            min="1"
                            value={formProducto.datos.precio}
                            onChange={(e) => setFormProducto({ ...formProducto, datos: { ...formProducto.datos, precio: e.target.value } })}
                          />
                        </div>
                        <div className="col">
                          <label className="form-label">Precio oferta (opcional)</label>
                          <input
                            type="number"
                            className="form-control"
                            min="1"
                            value={formProducto.datos.precioOferta || ''}
                            onChange={(e) => setFormProducto({ ...formProducto, datos: { ...formProducto.datos, precioOferta: e.target.value } })}
                          />
                        </div>
                      </div>
                      <div className="row g-2 mb-2">
                        <div className="col">
                          <label className="form-label">Stock</label>
                          <input
                            type="number"
                            className="form-control"
                            required
                            min="0"
                            value={formProducto.datos.stock}
                            onChange={(e) => setFormProducto({ ...formProducto, datos: { ...formProducto.datos, stock: e.target.value } })}
                          />
                        </div>
                        <div className="col">
                          <label className="form-label">Stock crítico</label>
                          <input
                            type="number"
                            className="form-control"
                            min="0"
                            value={formProducto.datos.stockCritico ?? 5}
                            onChange={(e) => setFormProducto({ ...formProducto, datos: { ...formProducto.datos, stockCritico: e.target.value } })}
                          />
                        </div>
                      </div>
                      <div className="mb-2">
                        <label className="form-label">Descripción</label>
                        <textarea
                          className="form-control"
                          rows="2"
                          value={formProducto.datos.descripcion || ''}
                          onChange={(e) => setFormProducto({ ...formProducto, datos: { ...formProducto.datos, descripcion: e.target.value } })}
                        />
                      </div>
                      <div className="mb-2">
                        <label className="form-label">URL Imagen</label>
                        <input
                          className="form-control"
                          value={formProducto.datos.imagen || ''}
                          onChange={(e) => setFormProducto({ ...formProducto, datos: { ...formProducto.datos, imagen: e.target.value } })}
                        />
                      </div>
                    </div>
                    <div className="modal-footer">
                      <button type="button" className="btn btn-secondary" onClick={() => setFormProducto(null)}>Cancelar</button>
                      <button type="submit" className="btn btn-primary">Guardar</button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* Modal Categoría */}
          {formCategoria && (
            <div className="modal show d-block">
              <div className="modal-dialog">
                <div className="modal-content">
                  <form onSubmit={guardarCategoria}>
                    <div className="modal-header">
                      <h5 className="modal-title">{formCategoria.modo === 'crear' ? 'Nueva Categoría' : 'Editar Categoría'}</h5>
                      <button type="button" className="btn-close" onClick={() => setFormCategoria(null)}></button>
                    </div>
                    <div className="modal-body">
                      <div className="mb-2">
                        <label className="form-label">Nombre</label>
                        <input
                          className="form-control"
                          required
                          value={formCategoria.datos.nombre}
                          onChange={(e) => setFormCategoria({ ...formCategoria, datos: { ...formCategoria.datos, nombre: e.target.value } })}
                        />
                      </div>
                      <div className="mb-2">
                        <label className="form-label">Descripción</label>
                        <input
                          className="form-control"
                          value={formCategoria.datos.descripcion || ''}
                          onChange={(e) => setFormCategoria({ ...formCategoria, datos: { ...formCategoria.datos, descripcion: e.target.value } })}
                        />
                      </div>
                    </div>
                    <div className="modal-footer">
                      <button type="button" className="btn btn-secondary" onClick={() => setFormCategoria(null)}>Cancelar</button>
                      <button type="submit" className="btn btn-primary">Guardar</button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}

          {/* Modal Usuario */}
          {formUsuario && (
            <div className="modal show d-block">
              <div className="modal-dialog">
                <div className="modal-content">
                  <form onSubmit={guardarUsuario}>
                    <div className="modal-header">
                      <h5 className="modal-title">{formUsuario.modo === 'crear' ? 'Nuevo Usuario' : 'Editar Usuario'}</h5>
                      <button type="button" className="btn-close" onClick={() => setFormUsuario(null)}></button>
                    </div>
                    <div className="modal-body">
                      <div className="mb-2">
                        <label className="form-label">RUN</label>
                        <input
                          className="form-control"
                          required
                          value={formUsuario.datos.run || ''}
                          onChange={(e) => setFormUsuario({ ...formUsuario, datos: { ...formUsuario.datos, run: e.target.value } })}
                        />
                      </div>
                      <div className="row g-2 mb-2">
                        <div className="col">
                          <label className="form-label">Nombre</label>
                          <input
                            className="form-control"
                            required
                            value={formUsuario.datos.nombre || ''}
                            onChange={(e) => setFormUsuario({ ...formUsuario, datos: { ...formUsuario.datos, nombre: e.target.value } })}
                          />
                        </div>
                        <div className="col">
                          <label className="form-label">Apellidos</label>
                          <input
                            className="form-control"
                            value={formUsuario.datos.apellidos || ''}
                            onChange={(e) => setFormUsuario({ ...formUsuario, datos: { ...formUsuario.datos, apellidos: e.target.value } })}
                          />
                        </div>
                      </div>
                      <div className="mb-2">
                        <label className="form-label">Correo</label>
                        <input
                          type="email"
                          className="form-control"
                          required
                          value={formUsuario.datos.correo || ''}
                          onChange={(e) => setFormUsuario({ ...formUsuario, datos: { ...formUsuario.datos, correo: e.target.value } })}
                        />
                      </div>
                      <div className="mb-2">
                        <label className="form-label">Contraseña {formUsuario.modo === 'editar' && '(dejar vacío para mantener)'}</label>
                        <input
                          type="password"
                          className="form-control"
                          required={formUsuario.modo === 'crear'}
                          value={formUsuario.datos.password || ''}
                          onChange={(e) => setFormUsuario({ ...formUsuario, datos: { ...formUsuario.datos, password: e.target.value } })}
                        />
                      </div>
                      <div className="mb-2">
                        <label className="form-label">Rol</label>
                        <select
                          className="form-select"
                          value={(formUsuario.datos.rol || 'CLIENTE').toUpperCase()}
                          onChange={(e) => setFormUsuario({ ...formUsuario, datos: { ...formUsuario.datos, rol: e.target.value } })}
                        >
                          <option value="CLIENTE">CLIENTE</option>
                          <option value="VENDEDOR">VENDEDOR</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </div>
                    </div>
                    <div className="modal-footer">
                      <button type="button" className="btn btn-secondary" onClick={() => setFormUsuario(null)}>Cancelar</button>
                      <button type="submit" className="btn btn-primary">Guardar</button>
                    </div>
                  </form>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}

export default Admin;