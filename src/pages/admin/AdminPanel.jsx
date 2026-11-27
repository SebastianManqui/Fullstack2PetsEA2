import React, { useState, useEffect } from 'react';
import { fetchProductos, obtenerUsuarioSesion } from '../../data/dataService';

const API_URL = 'http://localhost:8080/api/v1';

function AdminPanel() {
  const usuario = obtenerUsuarioSesion();
  const esAdmin = (usuario?.rol || '').toUpperCase() === 'ADMIN';

  const [productos, setProductos] = useState([]);
  const [boletas, setBoletas] = useState([]);
  const [mensaje, setMensaje] = useState('');
  const [error, setError] = useState('');

  const [nuevoProd, setNuevoProd] = useState({
    codigo: '',
    nombre: '',
    categoriaId: '1',
    plataforma: 'Perros',
    precio: '',
    stock: '10',
    stockCritico: '2',
    descripcion: '',
    imagenUrl: '/img/image1.jpg'
  });

  const obtenerToken = () =>
    localStorage.getItem('pets_access_token') ||
    localStorage.getItem('pets_token') ||
    localStorage.getItem('accessToken') ||
    usuario?.accessToken ||
    usuario?.token ||
    '';

  const cargarDatos = async () => {
    try {
      const listaProd = await fetchProductos();
      setProductos(listaProd);

      const respBoletas = await fetch(`${API_URL}/boletas`, {
        headers: { Authorization: `Bearer ${obtenerToken()}` }
      });
      if (respBoletas.ok) {
        const dataBoletas = await respBoletas.json();
        setBoletas(Array.isArray(dataBoletas) ? dataBoletas : dataBoletas.content || []);
      }
    } catch (err) {
      setError('Error al cargar los datos administrativos.');
    }
  };

  useEffect(() => {
    cargarDatos();
  }, []);

  const handleCrearProducto = async (e) => {
    e.preventDefault();
    setError('');
    setMensaje('');

    try {
      const resp = await fetch(`${API_URL}/productos`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${obtenerToken()}`
        },
        body: JSON.stringify({
          codigo: nuevoProd.codigo,
          nombre: nuevoProd.nombre,
          categoriaId: Number(nuevoProd.categoriaId),
          plataforma: nuevoProd.plataforma,
          precio: Number(nuevoProd.precio),
          stock: Number(nuevoProd.stock),
          stockCritico: Number(nuevoProd.stockCritico),
          descripcion: nuevoProd.descripcion,
          imagenUrl: nuevoProd.imagenUrl
        })
      });

      if (!resp.ok) {
        throw new Error('No autorizado o datos inválidos al crear producto.');
      }

      setMensaje('Producto creado correctamente en MySQL.');
      setNuevoProd({
        codigo: '',
        nombre: '',
        categoriaId: '1',
        plataforma: 'Perros',
        precio: '',
        stock: '10',
        stockCritico: '2',
        descripcion: '',
        imagenUrl: '/img/image1.jpg'
      });
      cargarDatos();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEliminarProducto = async (id) => {
    if (!window.confirm('¿Eliminar este producto de la base de datos?')) return;
    setError('');
    setMensaje('');

    try {
      const resp = await fetch(`${API_URL}/productos/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${obtenerToken()}` }
      });

      if (!resp.ok) {
        throw new Error('Solo un usuario con rol ADMIN puede eliminar productos.');
      }

      setMensaje('Producto eliminado.');
      cargarDatos();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container my-5" style={{ maxWidth: '1100px' }}>
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h1 className="fw-bold text-dark">Panel de Administración PETS</h1>
        <span className="badge bg-primary fs-6">Rol activo: {usuario?.rol}</span>
      </div>

      {mensaje && <div className="alert alert-success">{mensaje}</div>}
      {error && <div className="alert alert-danger">{error}</div>}

      {/* Formulario visible únicamente para ADMIN */}
      {esAdmin && (
        <div className="card shadow-sm border-0 p-4 mb-5">
          <h4 className="fw-bold mb-3">Agregar Nuevo Producto</h4>
          <form onSubmit={handleCrearProducto} className="row g-3">
            <div className="col-md-3">
              <input
                required
                className="form-control"
                placeholder="Código (ej: PROD13)"
                value={nuevoProd.codigo}
                onChange={(e) => setNuevoProd({ ...nuevoProd, codigo: e.target.value })}
              />
            </div>
            <div className="col-md-5">
              <input
                required
                className="form-control"
                placeholder="Nombre del producto"
                value={nuevoProd.nombre}
                onChange={(e) => setNuevoProd({ ...nuevoProd, nombre: e.target.value })}
              />
            </div>
            <div className="col-md-4">
              <select
                className="form-select"
                value={nuevoProd.categoriaId}
                onChange={(e) => setNuevoProd({ ...nuevoProd, categoriaId: e.target.value })}
              >
                <option value="1">Categoría: Perros</option>
                <option value="2">Categoría: Gatos</option>
                <option value="3">Categoría: Accesorios</option>
              </select>
            </div>
            <div className="col-md-3">
              <input
                required
                type="number"
                className="form-control"
                placeholder="Precio CLP"
                value={nuevoProd.precio}
                onChange={(e) => setNuevoProd({ ...nuevoProd, precio: e.target.value })}
              />
            </div>
            <div className="col-md-3">
              <input
                required
                type="number"
                className="form-control"
                placeholder="Stock"
                value={nuevoProd.stock}
                onChange={(e) => setNuevoProd({ ...nuevoProd, stock: e.target.value })}
              />
            </div>
            <div className="col-md-6">
              <input
                required
                className="form-control"
                placeholder="Descripción"
                value={nuevoProd.descripcion}
                onChange={(e) => setNuevoProd({ ...nuevoProd, descripcion: e.target.value })}
              />
            </div>
            <div className="col-12 text-end">
              <button type="submit" className="btn btn-success fw-bold">
                Guardar Producto
              </button>
            </div>
          </form>
        </div>
      )}

      <h4 className="fw-bold mb-3">Inventario Actual ({productos.length})</h4>
      <div className="table-responsive mb-5">
        <table className="table table-bordered bg-white align-middle">
          <thead className="table-light">
            <tr>
              <th>Código</th>
              <th>Nombre</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Stock</th>
              {esAdmin && <th>Acciones</th>}
            </tr>
          </thead>
          <tbody>
            {productos.map((p) => (
              <tr key={p.id || p.codigo}>
                <td>{p.codigo}</td>
                <td className="fw-semibold">{p.nombre}</td>
                <td>{p.categoria}</td>
                <td>${(p.precio || 0).toLocaleString()}</td>
                <td>{p.stock}</td>
                {esAdmin && (
                  <td>
                    <button
                      onClick={() => handleEliminarProducto(p.id)}
                      className="btn btn-sm btn-danger"
                    >
                      Eliminar
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h4 className="fw-bold mb-3">Boletas Registradas ({boletas.length})</h4>
      <div className="table-responsive">
        <table className="table table-bordered bg-white align-middle">
          <thead className="table-light">
            <tr>
              <th>ID</th>
              <th>Cliente</th>
              <th>Correo</th>
              <th>Total</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {boletas.map((b) => (
              <tr key={b.id}>
                <td>#{b.id}</td>
                <td>{b.clienteNombre} {b.clienteApellidos}</td>
                <td>{b.clienteCorreo}</td>
                <td className="fw-bold">${(b.total || 0).toLocaleString()}</td>
                <td><span className="badge bg-success">{b.estado}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default AdminPanel;