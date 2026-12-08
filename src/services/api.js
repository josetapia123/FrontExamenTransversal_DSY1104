// src/services/api.js
// Capa de comunicación con la API REST (a través del Gateway, puerto 8080).
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';
const CLAVE_SESION = 'creativamente_sesion';

// ---- Gestión de sesión (persiste al recargar con F5) ----
export const guardarSesion = (sesion) => {
    try { localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion)); } catch { /* sin storage */ }
};
export const leerSesion = () => {
    try { return JSON.parse(localStorage.getItem(CLAVE_SESION)); } catch { return null; }
};
export const borrarSesion = () => {
    try { localStorage.removeItem(CLAVE_SESION); } catch { /* sin storage */ }
};

// ---- Cliente HTTP: agrega el header Authorization: Bearer <token> ----
async function peticion(ruta, { metodo = 'GET', cuerpo, token } = {}) {
    const headers = { 'Content-Type': 'application/json' };
    const t = token ?? leerSesion()?.token;
    if (t) headers.Authorization = `Bearer ${t}`;

    const res = await fetch(`${BASE_URL}${ruta}`, {
        method: metodo,
        headers,
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
    });

    const texto = await res.text();
    let datos = null;
    try { datos = texto ? JSON.parse(texto) : null; } catch { datos = texto; }

    if (!res.ok) {
        const mensaje = typeof datos === 'string' ? datos : datos?.message || 'Error en la solicitud';
        const error = new Error(mensaje);
        error.status = res.status;
        throw error;
    }
    return datos;
}

export const login = (username, password) =>
    peticion('/auth/login', { metodo: 'POST', cuerpo: { username, password } });

// Renueva el token si aún está vigente; sirve también para validar la sesión guardada
export const refrescarToken = (token) =>
    peticion('/auth/refresh', { metodo: 'POST', token });

export const obtenerProyectos = () => peticion('/proyectos');
export const obtenerTareas = () => peticion('/tareas');
export const cambiarEstadoTarea = (id, estado) =>
    peticion(`/tareas/${id}/estado`, { metodo: 'PATCH', cuerpo: { estado } });
