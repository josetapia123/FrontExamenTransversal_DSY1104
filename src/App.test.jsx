import { render, screen, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import App from './App';
import * as api from './services/api';

vi.mock('./services/api', () => ({
    leerSesion: vi.fn(), guardarSesion: vi.fn(), borrarSesion: vi.fn(), refrescarToken: vi.fn(),
    obtenerProyectos: vi.fn(), obtenerTareas: vi.fn(), cambiarEstadoTarea: vi.fn(), login: vi.fn(),
}));

describe('App - gestión de sesión', () => {
    beforeEach(() => vi.clearAllMocks());

    it('sin sesión guardada muestra el login', async () => {
        api.leerSesion.mockReturnValue(null);
        render(<App />);
        expect(await screen.findByRole('button', { name: /ingresar al sistema/i })).toBeInTheDocument();
    });

    it('con sesión guardada (F5) restaura la vista del rol', async () => {
        api.leerSesion.mockReturnValue({ token: 't', vista: 'vista-cliente' });
        api.refrescarToken.mockResolvedValue({ token: 't2', vista: 'vista-cliente' });
        api.obtenerProyectos.mockResolvedValue([{ codigo: 'PR001', nombre: 'Camp X', cliente: 'TechStore S.A.', estado: 'En ejecución' }]);
        api.obtenerTareas.mockResolvedValue([]);
        render(<App />);
        expect(await screen.findByRole('heading', { name: /panel del cliente/i })).toBeInTheDocument();
        expect(screen.getByText('Camp X')).toBeInTheDocument();
        expect(api.obtenerTareas).not.toHaveBeenCalled(); // el cliente no consulta tareas
    });

    it('con token vencido borra la sesión y vuelve al login', async () => {
        api.leerSesion.mockReturnValue({ token: 'viejo', vista: 'vista-admin' });
        api.refrescarToken.mockRejectedValue(Object.assign(new Error('x'), { status: 401 }));
        render(<App />);
        await waitFor(() => expect(api.borrarSesion).toHaveBeenCalled());
        expect(await screen.findByRole('button', { name: /ingresar al sistema/i })).toBeInTheDocument();
    });
});
