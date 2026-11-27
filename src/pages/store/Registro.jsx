import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { registrarUsuario } from '../../data/dataService';

function Registro() {
  const [formData, setFormData] = useState({
    run: '',
    nombre: '',
    apellidos: '',
    correo: '',
    confirmarCorreo: '',
    password: '',
    confirmPassword: '',
    telefono: '',
    fechaNacimiento: '',
    direccion: '',
    region: '',
    comuna: ''
  });

  const [errors, setErrors] = useState({});
  const [apiError, setApiError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [cargando, setCargando] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });

    if (errors[name]) {
      setErrors({
        ...errors,
        [name]: ''
      });
    }
    if (apiError) setApiError('');
  };

  const validateForm = () => {
    const newErrors = {};

    if (!formData.run.trim()) {
      newErrors.run = 'El RUN es obligatorio.';
    }

    if (!formData.nombre.trim()) {
      newErrors.nombre = 'El nombre es obligatorio.';
    }

    if (!formData.apellidos.trim()) {
      newErrors.apellidos = 'Los apellidos son obligatorios.';
    }

    if (!formData.correo.trim()) {
      newErrors.correo = 'El correo electrónico es obligatorio.';
    } else if (!/\S+@\S+\.\S+/.test(formData.correo)) {
      newErrors.correo = 'Ingresa un correo electrónico válido.';
    }

    if (!formData.confirmarCorreo.trim()) {
      newErrors.confirmarCorreo = 'Debes confirmar tu correo.';
    } else if (formData.correo !== formData.confirmarCorreo) {
      newErrors.confirmarCorreo = 'Los correos electrónicos no coinciden.';
    }

    if (!formData.password) {
      newErrors.password = 'La contraseña es obligatoria.';
    } else if (formData.password.length < 6) {
      newErrors.password = 'La contraseña debe tener al menos 6 caracteres.';
    }

    if (!formData.confirmPassword) {
      newErrors.confirmPassword = 'Debes confirmar la contraseña.';
    } else if (formData.password !== formData.confirmPassword) {
      newErrors.confirmPassword = 'Las contraseñas no coinciden.';
    }

    if (!formData.fechaNacimiento) {
      newErrors.fechaNacimiento = 'La fecha de nacimiento es obligatoria.';
    }

    if (!formData.direccion.trim()) {
      newErrors.direccion = 'La dirección es obligatoria.';
    }

    if (!formData.region) {
      newErrors.region = 'Selecciona tu región.';
    }

    if (!formData.comuna) {
      newErrors.comuna = 'Selecciona tu comuna.';
    }

    return newErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formErrors = validateForm();

    if (Object.keys(formErrors).length > 0) {
      setErrors(formErrors);
      return;
    }

    setErrors({});
    setApiError('');
    setCargando(true);

    try {
      await registrarUsuario({
        run: formData.run.trim(),
        nombre: formData.nombre.trim(),
        apellidos: formData.apellidos.trim(),
        correo: formData.correo.trim(),
        password: formData.password,
        telefono: formData.telefono.trim(),
        fechaNacimiento: formData.fechaNacimiento,
        direccion: formData.direccion.trim(),
        region: formData.region,
        comuna: formData.comuna
      });

      setSubmitted(true);
      setTimeout(() => {
        navigate('/login');
      }, 1500);
    } catch (err) {
      setApiError(err.message || 'No se pudo completar el registro.');
    } finally {
      setCargando(false);
    }
  };

  return (
    <main className="container my-5" style={{ maxWidth: '600px' }}>
      <div className="card shadow-sm border-0 rounded-3 p-4">
        <div className="card-body">
          <h2 className="card-title text-center mb-4 fw-bold text-uppercase text-dark">
            Registro de Usuario
          </h2>

          {submitted && (
            <div className="alert alert-success text-center py-2" role="alert">
              ¡Registro exitoso! Redirigiendo a iniciar sesión...
            </div>
          )}

          {apiError && (
            <div className="alert alert-danger text-center py-2 small" role="alert">
              {apiError}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="row g-2 mb-3">
              <div className="col-md-6">
                <label htmlFor="run" className="form-label text-uppercase fs-7 fw-semibold">
                  RUN
                </label>
                <input
                  type="text"
                  id="run"
                  name="run"
                  className={`form-control ${errors.run ? 'is-invalid' : ''}`}
                  placeholder="Ej: 12.345.678-9"
                  value={formData.run}
                  onChange={handleChange}
                />
                {errors.run && <div className="invalid-feedback">{errors.run}</div>}
              </div>

              <div className="col-md-6">
                <label htmlFor="fechaNacimiento" className="form-label text-uppercase fs-7 fw-semibold">
                  Fecha de Nacimiento
                </label>
                <input
                  type="date"
                  id="fechaNacimiento"
                  name="fechaNacimiento"
                  className={`form-control ${errors.fechaNacimiento ? 'is-invalid' : ''}`}
                  value={formData.fechaNacimiento}
                  onChange={handleChange}
                />
                {errors.fechaNacimiento && (
                  <div className="invalid-feedback">{errors.fechaNacimiento}</div>
                )}
              </div>
            </div>

            <div className="row g-2 mb-3">
              <div className="col-md-6">
                <label htmlFor="nombre" className="form-label text-uppercase fs-7 fw-semibold">
                  Nombres
                </label>
                <input
                  type="text"
                  id="nombre"
                  name="nombre"
                  className={`form-control ${errors.nombre ? 'is-invalid' : ''}`}
                  placeholder="Ej: Juan"
                  value={formData.nombre}
                  onChange={handleChange}
                />
                {errors.nombre && <div className="invalid-feedback">{errors.nombre}</div>}
              </div>

              <div className="col-md-6">
                <label htmlFor="apellidos" className="form-label text-uppercase fs-7 fw-semibold">
                  Apellidos
                </label>
                <input
                  type="text"
                  id="apellidos"
                  name="apellidos"
                  className={`form-control ${errors.apellidos ? 'is-invalid' : ''}`}
                  placeholder="Ej: Pérez González"
                  value={formData.apellidos}
                  onChange={handleChange}
                />
                {errors.apellidos && <div className="invalid-feedback">{errors.apellidos}</div>}
              </div>
            </div>

            <div className="mb-3">
              <label htmlFor="correo" className="form-label text-uppercase fs-7 fw-semibold">
                Correo
              </label>
              <input
                type="email"
                id="correo"
                name="correo"
                className={`form-control ${errors.correo ? 'is-invalid' : ''}`}
                placeholder="correo@ejemplo.com"
                value={formData.correo}
                onChange={handleChange}
              />
              {errors.correo && <div className="invalid-feedback">{errors.correo}</div>}
            </div>

            <div className="mb-3">
              <label htmlFor="confirmarCorreo" className="form-label text-uppercase fs-7 fw-semibold">
                Confirmar Correo
              </label>
              <input
                type="email"
                id="confirmarCorreo"
                name="confirmarCorreo"
                className={`form-control ${errors.confirmarCorreo ? 'is-invalid' : ''}`}
                placeholder="Repite tu correo"
                value={formData.confirmarCorreo}
                onChange={handleChange}
              />
              {errors.confirmarCorreo && (
                <div className="invalid-feedback">{errors.confirmarCorreo}</div>
              )}
            </div>

            <div className="mb-3">
              <label htmlFor="password" className="form-label text-uppercase fs-7 fw-semibold">
                Contraseña
              </label>
              <input
                type="password"
                id="password"
                name="password"
                className={`form-control ${errors.password ? 'is-invalid' : ''}`}
                placeholder="••••••••"
                value={formData.password}
                onChange={handleChange}
              />
              {errors.password && <div className="invalid-feedback">{errors.password}</div>}
            </div>

            <div className="mb-3">
              <label htmlFor="confirmPassword" className="form-label text-uppercase fs-7 fw-semibold">
                Confirmar Contraseña
              </label>
              <input
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                className={`form-control ${errors.confirmPassword ? 'is-invalid' : ''}`}
                placeholder="••••••••"
                value={formData.confirmPassword}
                onChange={handleChange}
              />
              {errors.confirmPassword && (
                <div className="invalid-feedback">{errors.confirmPassword}</div>
              )}
            </div>

            <div className="mb-3">
              <label htmlFor="telefono" className="form-label text-uppercase fs-7 fw-semibold">
                Teléfono
              </label>
              <input
                type="tel"
                id="telefono"
                name="telefono"
                className="form-control"
                placeholder="+56 9 1234 5678"
                value={formData.telefono}
                onChange={handleChange}
              />
            </div>

            <div className="mb-3">
              <label htmlFor="direccion" className="form-label text-uppercase fs-7 fw-semibold">
                Dirección
              </label>
              <input
                type="text"
                id="direccion"
                name="direccion"
                className={`form-control ${errors.direccion ? 'is-invalid' : ''}`}
                placeholder="Ej: Av. Providencia 1234"
                value={formData.direccion}
                onChange={handleChange}
              />
              {errors.direccion && <div className="invalid-feedback">{errors.direccion}</div>}
            </div>

            <div className="row g-2 mb-3">
              <div className="col-md-6">
                <label htmlFor="region" className="form-label text-uppercase fs-7 fw-semibold">
                  Región
                </label>
                <select
                  id="region"
                  name="region"
                  className={`form-select ${errors.region ? 'is-invalid' : ''}`}
                  value={formData.region}
                  onChange={handleChange}
                >
                  <option value="">-- Seleccione la región --</option>
                  <option value="rm">Región Metropolitana de Santiago</option>
                  <option value="araucania">Región de la Araucanía</option>
                  <option value="nuble">Región de Ñuble</option>
                </select>
                {errors.region && <div className="invalid-feedback">{errors.region}</div>}
              </div>

              <div className="col-md-6">
                <label htmlFor="comuna" className="form-label text-uppercase fs-7 fw-semibold">
                  Comuna
                </label>
                <select
                  id="comuna"
                  name="comuna"
                  className={`form-select ${errors.comuna ? 'is-invalid' : ''}`}
                  value={formData.comuna}
                  onChange={handleChange}
                >
                  <option value="">-- Seleccione la comuna --</option>
                  <option value="santiago">Santiago</option>
                  <option value="linares">Linares</option>
                  <option value="concepcion">Concepción</option>
                </select>
                {errors.comuna && <div className="invalid-feedback">{errors.comuna}</div>}
              </div>
            </div>

            <button
              type="submit"
              disabled={cargando}
              className="btn btn-success w-100 text-uppercase fw-bold py-2 mt-3"
            >
              {cargando ? 'Registrando...' : 'Registrar'}
            </button>

            <p className="text-center mt-3 mb-0 text-muted small">
              ¿Ya tienes cuenta?{' '}
              <Link to="/login" className="text-success fw-bold text-decoration-none">
                Inicia sesión aquí
              </Link>
            </p>
          </form>
        </div>
      </div>
    </main>
  );
}

export default Registro;