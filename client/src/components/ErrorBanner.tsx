import { ApiError } from '../api/httpClient';

interface ErrorBannerProps {
  error: unknown;
  onDismiss?: () => void;
}

export function ErrorBanner({ error, onDismiss }: ErrorBannerProps) {
  if (!error) return null;

  const isApi = error instanceof ApiError;
  const statusCode = isApi ? error.statusCode : 0;
  const title = isApi ? error.friendlyTitle : 'Error inesperado';
  const hint = isApi
    ? error.friendlyHint
    : 'Ocurrió un problema al procesar la operación.';
  const messages = isApi
    ? error.messages
    : [error instanceof Error ? error.message : String(error)];
  const path = isApi ? error.path : undefined;

  const toneClass =
    statusCode === 403
      ? 'alert-forbidden'
      : statusCode === 401
        ? 'alert-warning'
        : statusCode === 404
          ? 'alert-info'
          : 'alert-error';

  return (
    <div className={`alert ${toneClass}`} role="alert">
      <div className="alert-header">
        <div className="alert-title-row">
          {statusCode > 0 && (
            <span className="status-pill">HTTP {statusCode}</span>
          )}
          <strong>{title}</strong>
        </div>
        {onDismiss && (
          <button
            type="button"
            className="btn-link"
            onClick={onDismiss}
            aria-label="Cerrar alerta"
          >
            ✕
          </button>
        )}
      </div>
      <p className="alert-hint">{hint}</p>
      <ul className="alert-messages">
        {messages.map((msg, idx) => (
          <li key={`${idx}-${msg}`}>{msg}</li>
        ))}
      </ul>
      {path && <code className="alert-path">Endpoint: {path}</code>}
    </div>
  );
}
