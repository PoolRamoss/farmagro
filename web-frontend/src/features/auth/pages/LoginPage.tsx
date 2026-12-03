import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getErrorMessage } from '../../../shared/api/apiError';
import { ROUTES } from '../../../shared/constants/routes';
import AuthLayout from '../components/AuthLayout';
import { useAuthStore } from '../store/authStore';
import { getHomeRouteForRole, readLoginLocationState } from '../utils/authRedirects';
import styles from '../Auth.module.css';

interface LoginFormValues {
  email: string;
  password: string;
}

const ERROR_ID = 'login-error';
const LOGIN_IMAGE = 'https://images.unsplash.com/photo-1464226184884-fa280b87c399?q=80&w=1200&auto=format&fit=crop';

export default function LoginPage() {
  const [values, setValues] = useState<LoginFormValues>({ email: '', password: '' });
  const [error, setError] = useState<string | null>(null);
  const { login, loading, user, endReason } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = readLoginLocationState(location.state).from;

  useEffect(() => {
    if (user) navigate(redirectTo ?? getHomeRouteForRole(user.role), { replace: true });
  }, [user, navigate, redirectTo]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target;
    setValues((previous) => ({ ...previous, [name]: value }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    try {
      await login(values.email.trim(), values.password);
    } catch (loginError: unknown) {
      setError(getErrorMessage(loginError, 'Correo o contraseña incorrectos.'));
    }
  };

  const errorProps = {
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? ERROR_ID : undefined,
  };

  return (
    <AuthLayout
      imageUrl={LOGIN_IMAGE}
      imageAlt="Campo de cultivo"
      quote={<>"El campo peruano merece<br /><em>la mejor tecnología</em>"</>}
      caption="FARMAGRO S.A. · Desde 2009"
      subtitle="Sistema de Gestión Agroquímica"
    >
      <h1 className={styles.title}>Accede al sistema</h1>
      <p className={styles.subtitle}>Ingresa tus credenciales para continuar.</p>

      {endReason === 'expired' && !error && (
        <div className={styles.info} role="status">Tu sesión expiró. Vuelve a iniciar sesión para continuar.</div>
      )}
      {error && <div id={ERROR_ID} className={styles.error} role="alert">{error}</div>}

      <form onSubmit={handleSubmit}>
        <div className={styles.field}>
          <label htmlFor="login-email" className={styles.label}>Correo electrónico</label>
          <input
            id="login-email"
            name="email"
            className={styles.input}
            type="email"
            autoComplete="email"
            placeholder="usuario@farmagro.com"
            value={values.email}
            onChange={handleChange}
            required
            {...errorProps}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="login-password" className={styles.label}>Contraseña</label>
          <input
            id="login-password"
            name="password"
            className={styles.input}
            type="password"
            autoComplete="current-password"
            placeholder="••••••••"
            value={values.password}
            onChange={handleChange}
            required
            {...errorProps}
          />
        </div>

        <button className={styles.btn} type="submit" disabled={loading}>
          {loading ? 'Verificando...' : 'Ingresar al sistema'}
        </button>
      </form>

      <span className={styles.publicLink}>
        ¿Eres un comprador nuevo? <Link to={ROUTES.register}>Regístrate aquí →</Link>
      </span>
      <span className={`${styles.publicLink} ${styles.publicLinkTight}`}>
        ¿Solo quieres ver productos? <Link to={ROUTES.catalog}>Ver catálogo →</Link>
      </span>
    </AuthLayout>
  );
}
