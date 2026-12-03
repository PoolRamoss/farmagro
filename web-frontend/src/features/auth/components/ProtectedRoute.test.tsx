import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { afterEach, describe, expect, it } from 'vitest';
import { ROUTER_FUTURE_FLAGS } from '../../../app/routerConfig';
import { ROUTES } from '../../../shared/constants/routes';
import { useAuthStore } from '../store/authStore';
import type { AuthUser } from '../types/auth.types';
import ProtectedRoute from './ProtectedRoute';

const INITIAL_STATE = useAuthStore.getState();

function user(role: AuthUser['role']): AuthUser {
  return { id: 'PER001', firstNames: 'Ana', lastNames: 'Quispe', email: 'ana@farmagro.pe', role, status: true };
}

function LoginScreen() {
  const location = useLocation();
  return <p>Pantalla de login, vuelve a {JSON.stringify(location.state)}</p>;
}

/** The persons screen is private and only for ADMIN, as in AppRouter. */
function renderPersonsRoute() {
  return render(
    <MemoryRouter initialEntries={[ROUTES.persons]} future={ROUTER_FUTURE_FLAGS}>
      <Routes>
        <Route path={ROUTES.login} element={<LoginScreen />} />
        <Route path={ROUTES.home} element={<p>Portada de la tienda</p>} />
        <Route path={ROUTES.dashboard} element={<p>Dashboard del panel</p>} />
        <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
          <Route path={ROUTES.persons} element={<p>Contenido privado de Personas</p>} />
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

describe('ProtectedRoute controls the visual access to private routes', () => {
  afterEach(() => useAuthStore.setState(INITIAL_STATE, true));

  it('shows nothing while the saved session has not been read yet, so private content never flashes', () => {
    useAuthStore.setState({ user: user('ADMIN'), initialized: false });
    const { container } = renderPersonsRoute();
    expect(container).toBeEmptyDOMElement();
  });

  it('without a session it opens the login and remembers the private page that was asked for', () => {
    useAuthStore.setState({ user: null, initialized: true });
    renderPersonsRoute();
    expect(screen.getByText(`Pantalla de login, vuelve a {"from":"${ROUTES.persons}"}`)).toBeInTheDocument();
    expect(screen.queryByText('Contenido privado de Personas')).not.toBeInTheDocument();
  });

  it('with a session of another role it returns the user to the home of that role, without the private content', () => {
    useAuthStore.setState({ user: user('VEND'), initialized: true });
    renderPersonsRoute();
    expect(screen.getByText('Dashboard del panel')).toBeInTheDocument();
    expect(screen.queryByText('Contenido privado de Personas')).not.toBeInTheDocument();
  });

  it('sends a store customer back to the store home', () => {
    useAuthStore.setState({ user: user('CLIENT'), initialized: true });
    renderPersonsRoute();
    expect(screen.getByText('Portada de la tienda')).toBeInTheDocument();
  });

  it('shows the private content to an allowed role', () => {
    useAuthStore.setState({ user: user('ADMIN'), initialized: true });
    renderPersonsRoute();
    expect(screen.getByText('Contenido privado de Personas')).toBeInTheDocument();
  });
});
