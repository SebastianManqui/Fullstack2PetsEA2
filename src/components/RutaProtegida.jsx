import React from 'react';
import { Navigate, Link } from 'react-router-dom';
import { obtenerUsuarioSesion } from '../data/dataService';

function RutaProtegida({ children, rolesPermitidos = [] }) {
  const usuario = obtenerUsuarioSesion();

  // 1. Si no hay sesión activa, redirige al login
  if (!usuario) {
    return <Navigate to="/login" replace />;
  }

  // 2. Si se exigen roles específicos, verifica permisos
  const rolActual = (usuario.rol || '').toUpperCase();
  if (rolesPermitidos.length > 0 && !rolesPermitidos.includes(rolActual)) {
    return (
      <div className="container my-5 text-center" style={{ maxWidth: '520px' }}>
        <div className="card border-danger shadow-sm p-4">
          <h2 className="text-danger fw-bold mb-3">Acceso Denegado</h2>
          <p className="text-muted mb-4">
            Tu cuenta tiene el rol <strong>{rolActual || 'CLIENTE'}</strong> y no cuenta con permisos para acceder a esta sección.
          </p>
          <Link to="/" className="btn btn-primary fw-bold">
            Volver al inicio
          </Link>
        </div>
      </div>
    );
  }

  return children;
}

export default RutaProtegida;