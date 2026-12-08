import { describe, it, expect, vi, beforeEach } from 'vitest';
import { login, refrescarToken, obtenerProyectos, cambiarEstadoTarea, guardarSesion, leerSesion, borrarSesion } from './api';

const respuesta = (status, cuerpo) => ({ ok: status < 400, status, text: async () => (typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo)) });

describe('services/api', () => {
    beforeEach(() => { localStorage.clear(); global.fetch = vi.fn(); });

    it('login envía credenciales y devuelve la sesión', async () => {
        fetch.mockResolvedValueOnce(respuesta(200, { token: 'abc', vista: 'vista-admin' }));
        const r = await login('admin', '1234');
        expect(r.token).toBe('abc');
        expect(fetch.mock.calls[0][1].method).toBe('POST');
    });

    it('lanza error con status 401 cuando las credenciales son incorrectas', async () => {
        fetch.mockResolvedValueOnce(respuesta(401, 'Credenciales incorrectas. Intente nuevamente.'));
        await expect(login('x', '1')).rejects.toMatchObject({ status: 401 });
    });

    it('agrega el header Bearer con el token guardado', async () => {
        guardarSesion({ token: 'tok123' });
        fetch.mockResolvedValueOnce(respuesta(200, []));
        await obtenerProyectos();
        expect(fetch.mock.calls[0][1].headers.Authorization).toBe('Bearer tok123');
    });

    it('persiste, lee y borra la sesión', () => {
        guardarSesion({ token: 'a' });
        expect(leerSesion()).toEqual({ token: 'a' });
        borrarSesion();
        expect(leerSesion()).toBeNull();
    });

    it('refrescarToken y cambiarEstadoTarea usan los métodos correctos', async () => {
        fetch.mockResolvedValue(respuesta(200, { ok: true }));
        await refrescarToken('t');
        await cambiarEstadoTarea(3, 'En progreso');
        expect(fetch.mock.calls[0][0]).toMatch(/\/auth\/refresh$/);
        expect(fetch.mock.calls[1][1].method).toBe('PATCH');
        expect(fetch.mock.calls[1][0]).toMatch(/\/tareas\/3\/estado$/);
    });
});
