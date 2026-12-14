import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { productsApi } from '../api/services';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';
import type { Product } from '../types/api';

interface ProductFormState {
  name: string;
  sku: string;
  category: string;
  price: string;
  stock: string;
  description: string;
  isAvailable: boolean;
}

const EMPTY_FORM: ProductFormState = {
  name: '',
  sku: '',
  category: 'Laptops',
  price: '',
  stock: '',
  description: '',
  isAvailable: true,
};

export function AdminProductsPage() {
  const { isAdmin, user } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<ProductFormState>(EMPTY_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const loadProducts = useCallback(async () => {
    setLoading(true);
    try {
      const data = await productsApi.list();
      setProducts(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadProducts();
  }, [loadProducts]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setSubmitting(true);

    const payload = {
      name: form.name,
      sku: form.sku,
      category: form.category || 'General',
      price: Number(form.price),
      stock: Number(form.stock),
      description: form.description || undefined,
      isAvailable: form.isAvailable,
    };

    try {
      if (editingId) {
        await productsApi.update(editingId, payload);
        setSuccessMsg('Producto actualizado correctamente.');
      } else {
        await productsApi.create(payload);
        setSuccessMsg('Producto creado exitosamente en el catálogo.');
      }
      setForm(EMPTY_FORM);
      setEditingId(null);
      await loadProducts();
    } catch (err) {
      setError(err);
    } finally {
      setSubmitting(false);
    }
  };

  const startEdit = (product: Product) => {
    setEditingId(product.id);
    setForm({
      name: product.name,
      sku: product.sku,
      category: product.category || 'General',
      price: String(product.price),
      stock: String(product.stock),
      description: product.description || '',
      isAvailable: product.isAvailable,
    });
    setError(null);
    setSuccessMsg(null);
  };

  const handleDelete = async (id: string) => {
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await productsApi.remove(id);
      setSuccessMsg(res.message);
      await loadProducts();
    } catch (err) {
      setError(err);
    }
  };

  const fillInvalidExample = () => {
    setEditingId(null);
    setForm({
      name: 'AB',
      sku: 'sku invalido!!',
      category: 'Laptops',
      price: '-50',
      stock: '-3',
      description: 'Prueba de error 400 DTO',
      isAvailable: true,
    });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Gestión de Productos (Solo ADMIN)</h1>
          <p>
            Operaciones de escritura protegidas por <code>@Roles(Role.ADMIN)</code>{' '}
            en <code>POST / PATCH / DELETE /api/v1/products</code>.
          </p>
        </div>
      </div>

      {!isAdmin && (
        <div className="alert alert-warning">
          <strong>Tu rol actual es {user?.role?.toUpperCase()}:</strong> puedes
          enviar el formulario o intentar eliminar un producto para comprobar la
          respuesta real <code>403 Forbidden</code> del backend NestJS.
        </div>
      )}

      {successMsg && (
        <div className="alert alert-success">
          <strong>{successMsg}</strong>
        </div>
      )}

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      <div className="card">
        <div className="page-header" style={{ marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>
            {editingId ? 'Editar producto' : 'Crear nuevo producto'}
          </h2>
          <div className="actions-row">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={fillInvalidExample}
            >
              Rellenar datos inválidos (400)
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                }}
              >
                Cancelar edición
              </button>
            )}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="filters-bar" noValidate>
          <div className="field">
            <label htmlFor="prod-name">Nombre</label>
            <input
              id="prod-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Ej. MacBook Air M4 15"
            />
          </div>

          <div className="field">
            <label htmlFor="prod-sku">SKU</label>
            <input
              id="prod-sku"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              placeholder="Ej. LAP-APP-004"
            />
          </div>

          <div className="field">
            <label htmlFor="prod-cat">Categoría</label>
            <input
              id="prod-cat"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              placeholder="Laptops"
            />
          </div>

          <div className="field" style={{ maxWidth: 140 }}>
            <label htmlFor="prod-price">Precio USD</label>
            <input
              id="prod-price"
              type="number"
              step="0.01"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
            />
          </div>

          <div className="field" style={{ maxWidth: 120 }}>
            <label htmlFor="prod-stock">Stock</label>
            <input
              id="prod-stock"
              type="number"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
            />
          </div>

          <div className="field" style={{ flexBasis: '100%' }}>
            <label htmlFor="prod-desc">Descripción</label>
            <textarea
              id="prod-desc"
              rows={2}
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>

          <label className="checkbox-row" style={{ flexBasis: '100%' }}>
            <input
              type="checkbox"
              checked={form.isAvailable}
              onChange={(e) =>
                setForm({ ...form, isAvailable: e.target.checked })
              }
            />
            Disponible para la venta
          </label>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={submitting}
          >
            {submitting
              ? 'Enviando...'
              : editingId
                ? 'Actualizar producto'
                : 'Crear producto'}
          </button>
        </form>
      </div>

      <div className="card table-wrap">
        <h2 style={{ marginTop: 0 }}>Inventario actual ({products.length})</h2>
        {loading ? (
          <p>Cargando productos...</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>SKU</th>
                <th>Categoría</th>
                <th>Precio</th>
                <th>Stock</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {products.map((p) => (
                <tr key={p.id}>
                  <td>{p.name}</td>
                  <td>
                    <code>{p.sku}</code>
                  </td>
                  <td>{p.category}</td>
                  <td>${Number(p.price).toFixed(2)}</td>
                  <td>{p.stock}</td>
                  <td>
                    <span
                      className={`badge ${p.isAvailable ? 'badge-ok' : 'badge-off'}`}
                    >
                      {p.isAvailable ? 'Activo' : 'Inactivo'}
                    </span>
                  </td>
                  <td>
                    <div className="actions-row">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => startEdit(p)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => void handleDelete(p.id)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
