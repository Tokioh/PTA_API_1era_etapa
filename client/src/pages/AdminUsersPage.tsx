import { useCallback, useEffect, useState } from 'react';
import { usersApi } from '../api/services';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';
import type { Role, User } from '../types/api';

export function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await usersApi.list();
      setUsers(data);
    } catch (err) {
      setUsers([]);
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const handleToggleRole = async (target: User) => {
    const nextRole: Role = target.role === 'admin' ? 'customer' : 'admin';
    setBusyId(target.id);
    setError(null);
    setFeedback(null);
    try {
      const updated = await usersApi.updateRole(target.id, nextRole);
      setFeedback(
        `Rol de ${updated.email} actualizado a ${updated.role.toUpperCase()}.`,
      );
      await loadUsers();
    } catch (err) {
      setError(err);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Administración de Usuarios (Solo ADMIN)</h1>
          <p>
            Consume <code>GET /api/v1/users</code> y{' '}
            <code>PATCH /api/v1/users/:id/role</code>. Los usuarios con rol{' '}
            <code>customer</code> reciben <code>403 Forbidden</code> desde el
            backend.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => void loadUsers()}
        >
          Recargar lista
        </button>
      </div>

      {feedback && (
        <div className="alert alert-success">
          <strong>{feedback}</strong>
        </div>
      )}

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      {loading ? (
        <div className="card loading-card">Consultando usuarios...</div>
      ) : users.length > 0 ? (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>
                    <code>{u.email}</code>
                  </td>
                  <td>
                    <span className={`role-badge role-${u.role}`}>
                      {u.role.toUpperCase()}
                    </span>
                  </td>
                  <td>{u.isActive ? 'Activo' : 'Inactivo'}</td>
                  <td>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      disabled={busyId === u.id || u.id === currentUser?.id}
                      onClick={() => void handleToggleRole(u)}
                    >
                      {u.id === currentUser?.id
                        ? 'Tu cuenta'
                        : `Cambiar a ${u.role === 'admin' ? 'customer' : 'admin'}`}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
