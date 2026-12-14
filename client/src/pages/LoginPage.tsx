import { useState, type FormEvent } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ErrorBanner } from '../components/ErrorBanner';

type AuthMode = 'login' | 'register';

export function LoginPage() {
  const { login, register, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo =
    (location.state as { from?: string } | null)?.from || '/';

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      if (mode === 'login') {
        await login({ email, password });
      } else {
        await register({ name, email, password });
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setMode('login');
    setEmail(demoEmail);
    setPassword(demoPassword);
    setError(null);
  };

  return (
    <div className="auth-wrapper">
      <div className="page-header">
        <div>
          <h1>Autenticación TechStore</h1>
          <p>
            Inicia sesión o regístrate para obtener un token JWT y operar según
            tu rol.
          </p>
        </div>
      </div>

      {isAuthenticated && user && (
        <div className="alert alert-info">
          <strong>Sesión activa:</strong> estás autenticado como{' '}
          <code>{user.email}</code> ({user.role}).
        </div>
      )}

      <div className="card">
        <div className="tabs">
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError(null);
            }}
          >
            Iniciar sesión
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError(null);
            }}
          >
            Crear cuenta (Customer)
          </button>
        </div>

        <ErrorBanner error={error} onDismiss={() => setError(null)} />

        <form onSubmit={handleSubmit} className="filters-bar" noValidate>
          {mode === 'register' && (
            <div className="field" style={{ flexBasis: '100%' }}>
              <label htmlFor="auth-name">Nombre completo</label>
              <input
                id="auth-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Kevin Alonso"
                autoComplete="name"
              />
            </div>
          )}

          <div className="field" style={{ flexBasis: '100%' }}>
            <label htmlFor="auth-email">Correo electrónico</label>
            <input
              id="auth-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="usuario@techstore.ec"
              autoComplete="email"
            />
          </div>

          <div className="field" style={{ flexBasis: '100%' }}>
            <label htmlFor="auth-password">Contraseña</label>
            <input
              id="auth-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              autoComplete={
                mode === 'login' ? 'current-password' : 'new-password'
              }
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: 6 }}
            disabled={submitting}
          >
            {submitting
              ? 'Procesando...'
              : mode === 'login'
                ? 'Entrar a TechStore'
                : 'Registrar cuenta'}
          </button>
        </form>

        <div className="demo-box">
          <p>
            <strong>Cuentas demo sembradas (seed inicial):</strong>
          </p>
          <div className="actions-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('admin@techstore.ec', 'Admin2026!')}
            >
              Usar ADMIN
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('cliente@techstore.ec', 'Cliente2026!')}
            >
              Usar CUSTOMER
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => fillDemo('admin@techstore.ec', 'clave-incorrecta')}
            >
              Probar 401
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
