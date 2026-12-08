// src/App.jsx
import React, { useState, useEffect, useCallback } from 'react';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Login from './components/Login';
import VistaCliente from './components/vistas/VistaCliente';
import VistaDirector from './components/vistas/VistaDirector';
import VistaEspecialista from './components/vistas/VistaEspecialista';
import VistaAdmin from './components/vistas/VistaAdmin';
import {
    leerSesion, guardarSesion, borrarSesion, refrescarToken,
    obtenerProyectos, obtenerTareas, cambiarEstadoTarea,
} from './services/api';

// Restricción de acceso en el frontend: qué datos y qué vista corresponde a cada rol.
// (La seguridad real la aplica el backend con JWT + roles; esto es experiencia de usuario.)
const PERMISOS = {
    'vista-admin':        { proyectos: true,  tareas: false },
    'vista-director':     { proyectos: true,  tareas: true  },
    'vista-especialista': { proyectos: false, tareas: true  },
    'vista-cliente':      { proyectos: true,  tareas: false },
};

export default function App() {
    const [usuarioActivo, setUsuarioActivo] = useState(null);
    const [cargandoSesion, setCargandoSesion] = useState(true);
    const [proyectos, setProyectos] = useState([]);
    const [tareas, setTareas] = useState([]);
    const [error, setError] = useState('');

    const handleLogout = useCallback(() => {
        borrarSesion();
        setUsuarioActivo(null);
        setProyectos([]);
        setTareas([]);
        setError('');
    }, []);

    // Carga solo los recursos que el rol puede consultar
    const cargarDatos = useCallback(async (sesion) => {
        const permisos = PERMISOS[sesion.vista] || {};
        try {
            const [p, t] = await Promise.all([
                permisos.proyectos ? obtenerProyectos() : Promise.resolve([]),
                permisos.tareas ? obtenerTareas() : Promise.resolve([]),
            ]);
            setProyectos(p);
            setTareas(t);
            setError('');
        } catch (e) {
            if (e.status === 401) handleLogout(); // token vencido o inválido
            else setError(e.message);
        }
    }, [handleLogout]);

    // Al recargar (F5): se recupera el token guardado y se valida/renueva contra la API
    useEffect(() => {
        const guardada = leerSesion();
        if (!guardada?.token) { setCargandoSesion(false); return; }
        refrescarToken(guardada.token)
            .then((nueva) => {
                guardarSesion(nueva);
                setUsuarioActivo(nueva);
                return cargarDatos(nueva);
            })
            .catch(() => borrarSesion())
            .finally(() => setCargandoSesion(false));
    }, [cargarDatos]);

    const handleLoginSuccess = (sesion) => {
        guardarSesion(sesion);
        setUsuarioActivo(sesion);
        cargarDatos(sesion);
    };

    const handleIniciarTarea = async (id) => {
        try {
            const actualizada = await cambiarEstadoTarea(id, 'En progreso');
            setTareas((prev) => prev.map((t) => (t.id === id ? actualizada : t)));
        } catch (e) {
            setError(e.message);
        }
    };

    if (cargandoSesion) {
        return <div className="text-center p-5 text-muted">Cargando sesión...</div>;
    }

    return (
        <div className="bg-light min-vh-100">
            {usuarioActivo && <Navbar onLogout={handleLogout} />}

            <main className="container pb-5">
                {!usuarioActivo ? (
                    <Login onLoginSuccess={handleLoginSuccess} />
                ) : (
                    <div>
                        {error && <div className="alert alert-danger" role="alert">{error}</div>}

                        {usuarioActivo.vista === 'vista-cliente' && <VistaCliente proyectos={proyectos} />}
                        {usuarioActivo.vista === 'vista-director' && <VistaDirector proyectos={proyectos} tareas={tareas} />}
                        {usuarioActivo.vista === 'vista-especialista' && (
                            <VistaEspecialista tareas={tareas} onIniciar={handleIniciarTarea} />
                        )}
                        {usuarioActivo.vista === 'vista-admin' && <VistaAdmin proyectos={proyectos} />}
                    </div>
                )}
            </main>

            {!usuarioActivo && <Footer />}
        </div>
    );
}
