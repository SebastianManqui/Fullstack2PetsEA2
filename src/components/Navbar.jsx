import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  obtenerCarrito,
  obtenerUsuarioSesion,
  logoutUsuario
} from '../data/dataService';

function Navbar() {
  const [totalItems, setTotalItems] = useState(0);
  const [usuario, setUsuario] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const sincronizarEstado = () => {
      const carrito = typeof obtenerCarrito === 'function' ? obtenerCarrito() : [];
      const cuenta = carrito.reduce((sum, item) => sum + item.cantidad, 0);
      setTotalItems(cuenta);

      const sesionActual = typeof obtenerUsuarioSesion === 'function' ? obtenerUsuarioSesion() : null;
      setUsuario(sesionActual);
    };

    sincronizarEstado();
    const interval = setInterval(sincronizarEstado, 1000);
    window.addEventListener('storage', sincronizarEstado);

    return () => {
      clearInterval(interval);
      window.removeEventListener('storage', sincronizarEstado);
    };
  }, []);

  const handleCerrarSesion = () => {
    if (typeof logoutUsuario === 'function') {
      logoutUsuario();
    }
    localStorage.removeItem('pets_usuario');
    localStorage.removeItem('pets_token');
    localStorage.removeItem('pets_access_token');
    localStorage.removeItem('pets_refresh_token');
    localStorage.removeItem('usuario');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');

    setUsuario(null);
    navigate('/login');
  };

  const rolUsuario = (usuario?.rol || '').toUpperCase();
  const puedeVerAdmin = rolUsuario === 'ADMIN' || rolUsuario === 'VENDEDOR';

  return (
    <nav style={{ backgroundColor: '#ffffff', borderBottom: '1px solid #e2e8f0', padding: '15px 30px', fontFamily: 'sans-serif', position: 'sticky', top: 0, zIndex: 1000 }}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '15px' }}>
        
        <Link to="/" style={{ fontSize: '24px', fontWeight: 'bold', color: '#1a252f', textDecoration: 'none' }}>
          PETS
        </Link>

        <div style={{ display: 'flex', gap: '18px', flexWrap: 'wrap', alignItems: 'center' }}>
          <Link to="/" style={{ color: '#4a5568', textDecoration: 'none', fontWeight: 'bold', fontSize: '14px' }}>Home</Link>
          <Link to="/productos" style={{ color: '#4a5568', textDecoration: 'none', fontWeight: 'bold', fontSize: '14px' }}>Productos</Link>
          <Link to="/categorias" style={{ color: '#4a5568', textDecoration: 'none', fontWeight: 'bold', fontSize: '14px' }}>Categorías</Link>
          <Link to="/ofertas" style={{ color: '#4a5568', textDecoration: 'none', fontWeight: 'bold', fontSize: '14px' }}>Ofertas</Link>
          <Link to="/nosotros" style={{ color: '#4a5568', textDecoration: 'none', fontWeight: 'bold', fontSize: '14px' }}>Nosotros</Link>
          <Link to="/blog" style={{ color: '#4a5568', textDecoration: 'none', fontWeight: 'bold', fontSize: '14px' }}>Blogs</Link>
          <Link to="/contacto" style={{ color: '#4a5568', textDecoration: 'none', fontWeight: 'bold', fontSize: '14px' }}>Contacto</Link>
          <Link to="/ubicacion" style={{ color: '#4a5568', textDecoration: 'none', fontWeight: 'bold', fontSize: '14px' }}>Ubicaciones</Link>

          {/* Enlace visible SOLO para roles ADMIN o VENDEDOR */}
          {puedeVerAdmin && (
            <Link
              to="/admin"
              style={{
                color: '#ffffff',
                backgroundColor: '#0083b0',
                padding: '5px 12px',
                borderRadius: '6px',
                textDecoration: 'none',
                fontWeight: 'bold',
                fontSize: '13px'
              }}
            >
              Panel Admin
            </Link>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          {usuario ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <span style={{ fontSize: '13px', color: '#2d3748', fontWeight: '600' }}>
                👤 {usuario.nombre} <span style={{ fontSize: '11px', backgroundColor: '#edf2f7', padding: '2px 6px', borderRadius: '4px' }}>{rolUsuario}</span>
              </span>
              <button
                onClick={handleCerrarSesion}
                style={{
                  backgroundColor: '#e53e3e',
                  color: '#ffffff',
                  border: 'none',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 'bold',
                  cursor: 'pointer'
                }}
              >
                Salir
              </button>
            </div>
          ) : (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Link
                to="/login"
                style={{
                  color: '#0083b0',
                  border: '1px solid #0083b0',
                  padding: '6px 12px',
                  borderRadius: '6px',
                  textDecoration: 'none',
                  fontWeight: 'bold',
                  fontSize: '13px'
                }}
              >
                Ingresar
              </Link>
              <Link
                to="/registro"
                style={{
                  color: '#4a5568',
                  textDecoration: 'none',
                  fontWeight: 'bold',
                  fontSize: '13px'
                }}
              >
                Registro
              </Link>
            </div>
          )}

          <Link
            to="/carrito"
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              backgroundColor: '#28a745',
              color: '#ffffff',
              padding: '9px 16px',
              borderRadius: '20px',
              textDecoration: 'none',
              fontWeight: 'bold',
              fontSize: '13px',
              boxShadow: '0 2px 6px rgba(40, 167, 69, 0.3)'
            }}
          >
            🛒 Carrito {totalItems > 0 && `(${totalItems})`}
          </Link>
        </div>
      </div>
    </nav>
  );
}

export default Navbar;