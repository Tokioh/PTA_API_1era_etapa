import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ordersApi, productsApi } from '../api/services';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';
import type { Product } from '../types/api';

export function ProductDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<unknown>(null);

  const [quantity, setQuantity] = useState('1');
  const [notes, setNotes] = useState('');
  const [ordering, setOrdering] = useState(false);
  const [orderError, setOrderError] = useState<unknown>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadProduct = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setLoadError(null);
    try {
      const data = await productsApi.getById(id);
      setProduct(data);
    } catch (err) {
      setProduct(null);
      setLoadError(err);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadProduct();
  }, [loadProduct]);

  const handleCreateOrder = async (e: FormEvent) => {
    e.preventDefault();
    if (!product) return;
    setOrderError(null);
    setSuccessMsg(null);
    setOrdering(true);

    try {
      const created = await ordersApi.create({
        productId: product.id,
        quantity: Number(quantity),
        notes: notes.trim() || undefined,
      });
      setSuccessMsg(
        `Pedido creado exitosamente (#${created.id.slice(0, 8)}…) por $${Number(created.total).toFixed(2)}.`,
      );
      setNotes('');
      await loadProduct();
    } catch (err) {
      setOrderError(err);
    } finally {
      setOrdering(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Detalle de Producto</h1>
          <p>
            Recurso consultado vía <code>GET /api/v1/products/{id}</code>
          </p>
        </div>
        <Link to="/" className="btn btn-secondary btn-sm">
          ← Volver al catálogo
        </Link>
      </div>

      <ErrorBanner error={loadError} />

      {loading ? (
        <div className="card loading-card">Cargando detalle del producto...</div>
      ) : product ? (
        <div className="grid-2">
          <section className="card">
            <div className="product-meta">
              <span>{product.category || 'General'}</span>
              <code>SKU: {product.sku}</code>
            </div>
            <h2 style={{ margin: '8px 0' }}>{product.name}</h2>
            <p style={{ color: 'var(--muted)' }}>
              {product.description || 'Sin descripción técnica registrada.'}
            </p>

            <div className="kv-list">
              <div className="kv-item">
                <span>Precio unitario</span>
                <strong>${Number(product.price).toFixed(2)}</strong>
              </div>
              <div className="kv-item">
                <span>Stock actual</span>
                <strong>{product.stock} unidades</strong>
              </div>
              <div className="kv-item">
                <span>Estado</span>
                <strong>
                  {product.isAvailable ? 'Disponible' : 'No disponible'}
                </strong>
              </div>
            </div>

            <p style={{ fontSize: '0.82rem', color: 'var(--muted)', marginBottom: 0 }}>
              ID: <code>{product.id}</code>
            </p>
          </section>

          <section className="card">
            <h2 style={{ marginTop: 0 }}>Realizar pedido (POST /orders)</h2>
            <p style={{ color: 'var(--muted)', fontSize: '0.9rem' }}>
              Operación de escritura permitida para usuarios autenticados (
              <code>customer</code> y <code>admin</code>). Descuenta el stock de
              forma automática.
            </p>

            {!isAuthenticated ? (
              <div className="alert alert-info">
                <strong>Requiere autenticación JWT:</strong> inicia sesión para
                crear un pedido sobre este producto.
                <div style={{ marginTop: 10 }}>
                  <button
                    type="button"
                    className="btn btn-primary btn-sm"
                    onClick={() =>
                      navigate('/login', {
                        state: { from: `/products/${product.id}` },
                      })
                    }
                  >
                    Ir a iniciar sesión
                  </button>
                </div>
              </div>
            ) : (
              <>
                {successMsg && (
                  <div className="alert alert-success">
                    <strong>{successMsg}</strong>{' '}
                    <Link to="/orders">Ver en Mis Pedidos →</Link>
                  </div>
                )}

                <ErrorBanner
                  error={orderError}
                  onDismiss={() => setOrderError(null)}
                />

                <form
                  onSubmit={handleCreateOrder}
                  className="filters-bar"
                  noValidate
                >
                  <div className="field" style={{ flexBasis: '100%' }}>
                    <label htmlFor="order-qty">
                      Cantidad (disponible: {product.stock})
                    </label>
                    <input
                      id="order-qty"
                      type="number"
                      value={quantity}
                      onChange={(e) => setQuantity(e.target.value)}
                    />
                  </div>

                  <div className="field" style={{ flexBasis: '100%' }}>
                    <label htmlFor="order-notes">Notas de entrega (opcional)</label>
                    <textarea
                      id="order-notes"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Ej. Entregar en horario de oficina"
                    />
                  </div>

                  <div className="actions-row" style={{ width: '100%' }}>
                    <button
                      type="submit"
                      className="btn btn-primary"
                      disabled={ordering}
                    >
                      {ordering ? 'Creando pedido...' : 'Confirmar solicitud'}
                    </button>
                    <button
                      type="button"
                      className="btn btn-secondary btn-sm"
                      onClick={() => setQuantity(String(product.stock + 50))}
                      title="Coloca una cantidad mayor al stock para comprobar el error 400 de negocio"
                    >
                      Probar error 400 (sin stock)
                    </button>
                  </div>
                </form>

                <p
                  style={{
                    fontSize: '0.8rem',
                    color: 'var(--muted)',
                    marginTop: 12,
                    marginBottom: 0,
                  }}
                >
                  Sesión activa: <code>{user?.email}</code> ({user?.role})
                </p>
              </>
            )}
          </section>
        </div>
      ) : null}
    </div>
  );
}
