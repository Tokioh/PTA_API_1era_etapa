import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { API_BASE_URL, SWAGGER_DOCS_URL } from '../api/httpClient';
import { healthApi } from '../api/services';
import type { HealthStatus } from '../types/api';

export function Layout() {
  const { user, isAuthenticated, isAdmin, logout, sessionNotice, clearSessionNotice } =
    useAuth();
  const navigate = useNavigate();
  const [health, setHealth] = useState<HealthStatus | null>(null);
  const [apiOffline, setApiOffline] = useState(false);

  useEffect(() => {
    let active = true;
    healthApi
      .check()
      .then((res) => {
        if (active) {
          setHealth(res);
          setApiOffline(false);
        }
      })
      .catch(() => {
        if (active) {
          setApiOffline(true);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="container topbar-inner">
          <Link to="/" className="brand">
            <span className="brand-mark">TS</span>
            <div>
              <strong>TechStore Web</strong>
              <small>Cliente Integrado NestJS · Etapa 4</small>
            </div>
          </Link>

          <nav className="nav-links" aria-label="Navegación principal">
            <NavLink to="/" end>
              Catálogo
            </NavLink>
            <NavLink to="/orders">
              {isAdmin ? 'Pedidos (Todos)' : 'Mis Pedidos'}
            </NavLink>
            <NavLink to="/admin/products">Gestión Productos</NavLink>
            <NavLink to="/admin/users">Usuarios</NavLink>
            <a
              href={SWAGGER_DOCS_URL}
              target="_blank"
              rel="noreferrer"
              className="nav-external"
            >
              Swagger ↗
            </a>
          </nav>

          <div className="session-box">
            {isAuthenticated && user ? (
              <>
                <div className="user-chip">
                  <span className="user-name">{user.name}</span>
                  <span className={`role-badge role-${user.role}`}>
                    {user.role.toUpperCase()}
                  </span>
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleLogout}
                >
                  Salir
                </button>
              </>
            ) : (
              <Link to="/login" className="btn btn-primary btn-sm">
                Iniciar sesión
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="container main-content">
        {sessionNotice && (
          <div className="alert alert-warning" role="status">
            <div className="alert-header">
              <strong>Aviso de sesión</strong>
              <button
                type="button"
                className="btn-link"
                onClick={clearSessionNotice}
              >
                ✕
              </button>
            </div>
            <p className="alert-hint">{sessionNotice}</p>
          </div>
        )}

        <Outlet />
      </main>

      <footer className="footer">
        <div className="container footer-inner">
          <div>
            <strong>TechStore API</strong> · Endpoint activo:{' '}
            <code>{API_BASE_URL}</code>
          </div>
          <div className="health-indicator">
            <span
              className={`dot ${apiOffline ? 'dot-offline' : health ? 'dot-online' : 'dot-idle'}`}
            />
            {apiOffline
              ? 'API sin conexión'
              : health
                ? `API v${health.version} (${health.environment})`
                : 'Verificando API...'}
          </div>
        </div>
      </footer>
    </div>
  );
}
