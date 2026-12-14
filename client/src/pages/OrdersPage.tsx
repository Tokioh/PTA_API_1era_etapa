import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ordersApi } from '../api/services';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';
import type { Order } from '../types/api';

const NON_EXISTENT_ORDER_UUID = '00000000-0000-4000-8000-000000000404';

export function OrdersPage() {
  const { isAdmin, user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [actionError, setActionError] = useState<unknown>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const loadOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await ordersApi.list();
      setOrders(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleStatusChange = async (
    orderId: string,
    status: 'confirmed' | 'cancelled',
  ) => {
    setBusyId(orderId);
    setActionError(null);
    setFeedback(null);
    try {
      await ordersApi.update(orderId, { status });
      setFeedback(
        status === 'confirmed'
          ? 'Pedido confirmado exitosamente.'
          : 'Pedido cancelado y stock repuesto en inventario.',
      );
      await loadOrders();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (orderId: string) => {
    setBusyId(orderId);
    setActionError(null);
    setFeedback(null);
    try {
      const res = await ordersApi.remove(orderId);
      setFeedback(res.message);
      await loadOrders();
    } catch (err) {
      setActionError(err);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>{isAdmin ? 'Todos los Pedidos (Vista ADMIN)' : 'Mis Pedidos'}</h1>
          <p>
            Consumo autenticado de <code>GET /api/v1/orders</code> para{' '}
            <strong>{user?.email}</strong> ({user?.role}).
          </p>
        </div>
        <div className="actions-row">
          <Link
            to={`/orders/${NON_EXISTENT_ORDER_UUID}`}
            className="btn btn-secondary btn-sm"
          >
            Probar pedido 404
          </Link>
          <Link to="/" className="btn btn-primary btn-sm">
            + Crear pedido desde catálogo
          </Link>
        </div>
      </div>

      {feedback && (
        <div className="alert alert-success">
          <strong>{feedback}</strong>
        </div>
      )}

      <ErrorBanner error={error} onDismiss={() => setError(null)} />
      <ErrorBanner error={actionError} onDismiss={() => setActionError(null)} />

      {loading ? (
        <div className="card loading-card">Cargando pedidos...</div>
      ) : orders.length === 0 ? (
        <div className="card loading-card">
          <p>Aún no existen pedidos registrados para tu cuenta.</p>
          <Link to="/" className="btn btn-primary btn-sm">
            Explorar productos
          </Link>
        </div>
      ) : (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Pedido</th>
                <th>Producto</th>
                {isAdmin && <th>Cliente</th>}
                <th>Cant.</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id}>
                  <td>
                    <Link to={`/orders/${order.id}`}>
                      <code>{order.id.slice(0, 8)}…</code>
                    </Link>
                  </td>
                  <td>{order.product?.name ?? order.productId}</td>
                  {isAdmin && <td>{order.user?.email ?? order.userId}</td>}
                  <td>{order.quantity}</td>
                  <td>
                    <strong>${Number(order.total).toFixed(2)}</strong>
                  </td>
                  <td>
                    <span className={`badge badge-${order.status}`}>
                      {order.status}
                    </span>
                  </td>
                  <td>
                    <div className="actions-row">
                      <Link
                        to={`/orders/${order.id}`}
                        className="btn btn-secondary btn-sm"
                      >
                        Detalle
                      </Link>
                      {order.status === 'pending' && (
                        <>
                          <button
                            type="button"
                            className="btn btn-success btn-sm"
                            disabled={busyId === order.id}
                            onClick={() =>
                              void handleStatusChange(order.id, 'confirmed')
                            }
                            title={
                              isAdmin
                                ? 'Confirmar pedido'
                                : 'Solo ADMIN puede confirmar (demuestra 403 real del backend)'
                            }
                          >
                            {isAdmin ? 'Confirmar' : 'Confirmar (403)'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={busyId === order.id}
                            onClick={() =>
                              void handleStatusChange(order.id, 'cancelled')
                            }
                          >
                            Cancelar
                          </button>
                        </>
                      )}
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        disabled={busyId === order.id}
                        onClick={() => void handleDelete(order.id)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
