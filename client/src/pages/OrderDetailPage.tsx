import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ordersApi } from '../api/services';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';
import type { Order, OrderStatus } from '../types/api';

export function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAdmin } = useAuth();

  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);

  const [quantity, setQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState<OrderStatus>('pending');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<unknown>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadOrder = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await ordersApi.getById(id);
      setOrder(data);
      setQuantity(String(data.quantity));
      setNotes(data.notes ?? '');
      setStatus(data.status);
    } catch (err) {
      setOrder(null);
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadOrder();
  }, [loadOrder]);

  const handleUpdate = async (e: FormEvent) => {
    e.preventDefault();
    if (!order) return;
    setSaving(true);
    setSaveError(null);
    setSuccessMsg(null);
    try {
      const payload: { quantity?: number; notes?: string; status?: OrderStatus } = {
        notes,
      };
      if (Number(quantity) !== order.quantity) {
        payload.quantity = Number(quantity);
      }
      if (status !== order.status) {
        payload.status = status;
      }

      const updated = await ordersApi.update(order.id, payload);
      setOrder({ ...order, ...updated });
      setSuccessMsg('Pedido actualizado correctamente.');
    } catch (err) {
      setSaveError(err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Detalle de Pedido</h1>
          <p>
            Consulta protegida vía <code>GET /api/v1/orders/{id}</code>
          </p>
        </div>
        <Link to="/orders" className="btn btn-secondary btn-sm">
          ← Volver a pedidos
        </Link>
      </div>

      <ErrorBanner error={loadError} />

      {loading ? (
        <div className="card loading-card">Cargando detalle del pedido...</div>
      ) : order ? (
        <div className="grid-2">
          <section className="card">
            <div className="product-meta">
              <span>Pedido #{order.id.slice(0, 8)}</span>
              <span className={`badge badge-${order.status}`}>
                {order.status}
              </span>
            </div>
            <h2 style={{ margin: '8px 0' }}>
              {order.product?.name ?? 'Producto asociado'}
            </h2>

            <div className="kv-list">
              <div className="kv-item">
                <span>Cantidad</span>
                <strong>{order.quantity}</strong>
              </div>
              <div className="kv-item">
                <span>Precio unitario</span>
                <strong>${Number(order.unitPrice).toFixed(2)}</strong>
              </div>
              <div className="kv-item">
                <span>Total</span>
                <strong>${Number(order.total).toFixed(2)}</strong>
              </div>
            </div>

            <p style={{ fontSize: '0.85rem', color: 'var(--muted)' }}>
              Notas actuales: <strong>{order.notes || 'Sin notas'}</strong>
            </p>
            <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: 0 }}>
              ID completo: <code>{order.id}</code>
            </p>
          </section>

          <section className="card">
            <h2 style={{ marginTop: 0 }}>Actualizar pedido (PATCH /orders/:id)</h2>

            {successMsg && (
              <div className="alert alert-success">
                <strong>{successMsg}</strong>
              </div>
            )}

            <ErrorBanner error={saveError} onDismiss={() => setSaveError(null)} />

            <form onSubmit={handleUpdate} className="filters-bar" noValidate>
              <div className="field" style={{ flexBasis: '100%' }}>
                <label htmlFor="edit-qty">Cantidad</label>
                <input
                  id="edit-qty"
                  type="number"
                  value={quantity}
                  onChange={(e) => setQuantity(e.target.value)}
                />
              </div>

              <div className="field" style={{ flexBasis: '100%' }}>
                <label htmlFor="edit-status">
                  Estado ({isAdmin ? 'ADMIN puede confirmar' : 'CUSTOMER solo puede cancelar'})
                </label>
                <select
                  id="edit-status"
                  value={status}
                  onChange={(e) => setStatus(e.target.value as OrderStatus)}
                >
                  <option value="pending">pending</option>
                  <option value="confirmed">confirmed (solo ADMIN)</option>
                  <option value="cancelled">cancelled</option>
                </select>
              </div>

              <div className="field" style={{ flexBasis: '100%' }}>
                <label htmlFor="edit-notes">Notas de entrega</label>
                <textarea
                  id="edit-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary"
                disabled={saving}
              >
                {saving ? 'Guardando...' : 'Guardar cambios'}
              </button>
            </form>
          </section>
        </div>
      ) : null}
    </div>
  );
}
