import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactElement } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { ROUTER_FUTURE_FLAGS } from '../app/routerConfig';

interface RouteDefinition {
  path: string;
  element: ReactElement;
}

/** A start path, or a start path with the router state another screen would pass to it. */
type InitialEntry = string | { pathname: string; state: unknown };

/** Renders routes inside an in-memory router starting at `initialEntry`. */
export function renderWithRouter(routes: RouteDefinition[], initialEntry: InitialEntry) {
  const user = userEvent.setup({ delay: null });
  const utils = render(
    <MemoryRouter initialEntries={[initialEntry]} future={ROUTER_FUTURE_FLAGS}>
      <Routes>
        {routes.map((route) => (
          <Route key={route.path} path={route.path} element={route.element} />
        ))}
      </Routes>
    </MemoryRouter>,
  );
  return { user, ...utils };
}
