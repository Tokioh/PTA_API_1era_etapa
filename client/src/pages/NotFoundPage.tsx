import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="card loading-card">
      <h1>404 — Ruta no encontrada</h1>
      <p>La página solicitada no existe en TechStore Web.</p>
      <Link to="/" className="btn btn-primary btn-sm">
        Ir al catálogo principal
      </Link>
    </div>
  );
}
