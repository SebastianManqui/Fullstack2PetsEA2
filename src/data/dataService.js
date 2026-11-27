// src/data/dataService.js

export const API_USUARIOS =
  process.env.REACT_APP_API_USUARIOS ||
  process.env.REACT_APP_API_URL ||
  'http://localhost:8081/api/v1';

export const API_PRODUCTOS =
  process.env.REACT_APP_API_PRODUCTOS ||
  process.env.REACT_APP_API_URL ||
  'http://localhost:8082/api/v1';

export const API_VENTAS =
  process.env.REACT_APP_API_VENTAS ||
  process.env.REACT_APP_API_URL ||
  'http://localhost:8083/api/v1';

const intentarRefreshToken = async () => {
  const refreshToken = localStorage.getItem('refreshToken');
  if (!refreshToken) return null;

  try {
    const resp = await fetch(`${API_USUARIOS}/auth/refresh`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    });

    if (!resp.ok) {
      logoutUsuario();
      return null;
    }

    const data = await resp.json();
    if (data.accessToken) {
      localStorage.setItem('accessToken', data.accessToken);
    }
    if (data.refreshToken) {
      localStorage.setItem('refreshToken', data.refreshToken);
    }
    return data.accessToken || null;
  } catch {
    return null;
  }
};

export const apiFetchBase = async (baseUrl, endpoint, options = {}, reintentado = false) => {
  const token = localStorage.getItem('accessToken');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${baseUrl}${endpoint}`, {
    ...options,
    headers,
  });

  if (
    response.status === 401 &&
    !reintentado &&
    !endpoint.includes('/auth/login') &&
    !endpoint.includes('/auth/refresh')
  ) {
    const nuevoToken = await intentarRefreshToken();
    if (nuevoToken) {
      return apiFetchBase(baseUrl, endpoint, options, true);
    }
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.mensaje || errorData.message || `Error ${response.status}`);
  }

  if (response.status === 204) return null;
  return response.json();
};

// Adapta el JSON de ms-productos al formato que esperan los componentes de PETS
const adaptarProducto = (p) => ({
  id: p.id,
  codigo: p.codigo,
  nombre: p.nombre,
  descripcion: p.descripcion,
  precio: p.enOferta && p.precioFinal ? p.precioFinal : p.precio,
  precioOriginal: p.precio,
  precioOferta: p.precioOferta,
  enOferta: Boolean(p.enOferta || (p.precioOferta && p.precioOferta < p.precio)),
  stock: p.stock,
  stockCritico: p.stockCritico ?? 5,
  critico: Boolean(p.critico ?? (p.stock <= (p.stockCritico ?? 5))),
  categoria: p.categoriaNombre || p.categoria || 'General',
  categoriaId: p.categoriaId || 1,
  imagen: p.imagenUrl || p.imagen || '/img/image1.jpg',
});

//productos y categorias
export const fetchProductos = async () => {
  const data = await apiFetchBase(API_PRODUCTOS, '/productos');
  const lista = Array.isArray(data) ? data : data?.content || [];
  const adaptados = lista.map(adaptarProducto);
  localStorage.setItem('pets_productos', JSON.stringify(adaptados));
  return adaptados;
};

export const fetchProductoPorId = async (id) => {
  const data = await apiFetchBase(API_PRODUCTOS, `/productos/${id}`);
  return adaptarProducto(data);
};

export const fetchProductosOfertas = async () => {
  try {
    const data = await apiFetchBase(API_PRODUCTOS, '/productos/ofertas');
    const lista = Array.isArray(data) ? data : data?.content || [];
    return lista.map(adaptarProducto);
  } catch {
    const todos = await fetchProductos();
    return todos.filter((p) => p.enOferta);
  }
};

export const fetchCategorias = async () => {
  try {
    const data = await apiFetchBase(API_PRODUCTOS, '/categorias');
    return Array.isArray(data) ? data : data?.content || [];
  } catch {
    // Respaldo si ms-productos aún no expone /categorias
    const prods = await fetchProductos();
    const unicas = Array.from(new Set(prods.map((p) => p.categoria)));
    return unicas.map((nombre, idx) => ({
      id: idx + 1,
      nombre,
      descripcion: `Productos de ${nombre}`,
    }));
  }
};

export const getProductos = () => {
  return JSON.parse(localStorage.getItem('pets_productos') || '[]');
};

//autenticacion y usuarios
export const loginUsuario = async (correo, password) => {
  const data = await apiFetchBase(API_USUARIOS, '/auth/login', {
    method: 'POST',
    body: JSON.stringify({ correo, password }),
  });

  if (data.accessToken) localStorage.setItem('accessToken', data.accessToken);
  if (data.refreshToken) localStorage.setItem('refreshToken', data.refreshToken);
  if (data.usuario) localStorage.setItem('usuario', JSON.stringify(data.usuario));
  return data;
};

export const registrarUsuario = async (datosRegistro) => {
  return apiFetchBase(API_USUARIOS, '/auth/registro', {
    method: 'POST',
    body: JSON.stringify(datosRegistro),
  });
};

export const obtenerPerfilActual = async () => {
  return apiFetchBase(API_USUARIOS, '/auth/me');
};

// Valida la sesión contra ms-usuarios al recargar la página (F5)
export const validarSesionBackend = async () => {
  const token = localStorage.getItem('accessToken');
  if (!token) return null;

  try {
    const usuarioActual = await obtenerPerfilActual();
    if (usuarioActual) {
      localStorage.setItem('usuario', JSON.stringify(usuarioActual));
    }
    return usuarioActual;
  } catch {
    logoutUsuario();
    return null;
  }
};

export const logoutUsuario = () => {
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('usuario');
};

export const obtenerUsuarioSesion = () => {
  return JSON.parse(localStorage.getItem('usuario') || 'null');
};

//carrito
export const obtenerCarrito = () => {
  return JSON.parse(localStorage.getItem('pets_carrito') || '[]');
};

export const agregarAlCarrito = (producto) => {
  const carrito = obtenerCarrito();
  const existe = carrito.find((item) => item.codigo === producto.codigo);

  if (existe) {
    existe.cantidad += 1;
  } else {
    carrito.push({ ...producto, cantidad: 1 });
  }

  localStorage.setItem('pets_carrito', JSON.stringify(carrito));
};

export const eliminarDelCarrito = (codigo) => {
  const carrito = obtenerCarrito();
  const item = carrito.find((i) => i.codigo === codigo);

  if (item && item.cantidad > 1) {
    item.cantidad -= 1;
    localStorage.setItem('pets_carrito', JSON.stringify(carrito));
  } else {
    const nuevoCarrito = carrito.filter((i) => i.codigo !== codigo);
    localStorage.setItem('pets_carrito', JSON.stringify(nuevoCarrito));
  }
};

export const vaciarCarrito = () => {
  localStorage.setItem('pets_carrito', JSON.stringify([]));
};

export const obtenerTotalCarrito = () => {
  const carrito = obtenerCarrito();
  return carrito.reduce((sum, item) => sum + item.precio * item.cantidad, 0);
};


//boletas y ventas
export const crearBoleta = async (datosCompra) => {
  return apiFetchBase(API_VENTAS, '/ventas', {
    method: 'POST',
    body: JSON.stringify(datosCompra),
  });
};

export const obtenerMisBoletas = async () => {
  return apiFetchBase(API_VENTAS, '/ventas/mis-compras');
};

export const obtenerTodasLasVentas = async () => {
  return apiFetchBase(API_VENTAS, '/ventas');
};

export const obtenerVentaPorId = async (id) => {
  return apiFetchBase(API_VENTAS, `/ventas/${id}`);
};