import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { productsApi } from '../api/services';
import { ErrorBanner } from '../components/ErrorBanner';
import { useAuth } from '../context/AuthContext';
import type { Product } from '../types/api';

const NON_EXISTENT_UUID = '00000000-0000-4000-8000-000000000404';

export function CatalogPage() {
  const { isAdmin } = useAuth();
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [availability, setAvailability] = useState<'all' | 'true' | 'false'>('all');

  const fetchProducts = useCallback(
    async (filters?: {
      search?: string;
      category?: string;
      availability?: 'all' | 'true' | 'false';
    }) => {
      setLoading(true);
      setError(null);
      try {
        const s = filters?.search ?? search;
        const c = filters?.category ?? category;
        const av = filters?.availability ?? availability;
        const data = await productsApi.list({
          search: s.trim() || undefined,
          category: c.trim() || undefined,
          isAvailable: av === 'all' ? undefined : av === 'true',
        });
        setProducts(data);
      } catch (err) {
        setError(err);
      } finally {
        setLoading(false);
      }
    },
    [search, category, availability],
  );

  useEffect(() => {
    void fetchProducts({ search: '', category: '', availability: 'all' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleFilterSubmit = (e: FormEvent) => {
    e.preventDefault();
    void fetchProducts();
  };

  const handleReset = () => {
    setSearch('');
    setCategory('');
    setAvailability('all');
    void fetchProducts({ search: '', category: '', availability: 'all' });
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Catálogo de Productos</h1>
          <p>
            Consulta pública en tiempo real desde <code>GET /api/v1/products</code>.
          </p>
        </div>
        <div className="actions-row">
          <Link
            to={`/products/${NON_EXISTENT_UUID}`}
            className="btn btn-secondary btn-sm"
            title="Abre un UUID inexistente para verificar el manejo del error 404"
          >
            Probar error 404
          </Link>
          {isAdmin && (
            <Link to="/admin/products" className="btn btn-primary btn-sm">
              + Nuevo producto
            </Link>
          )}
        </div>
      </div>

      <div className="card">
        <form onSubmit={handleFilterSubmit} className="filters-bar">
          <div className="field">
            <label htmlFor="filter-search">Buscar (nombre, SKU o detalle)</label>
            <input
              id="filter-search"
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Ej. ASUS, Monitor, LAP-..."
            />
          </div>

          <div className="field">
            <label htmlFor="filter-category">Categoría</label>
            <select
              id="filter-category"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              <option value="">Todas</option>
              <option value="Laptops">Laptops</option>
              <option value="Monitores">Monitores</option>
              <option value="Perifericos">Perifericos</option>
              <option value="Almacenamiento">Almacenamiento</option>
              <option value="Audio">Audio</option>
              <option value="General">General</option>
            </select>
          </div>

          <div className="field">
            <label htmlFor="filter-available">Disponibilidad</label>
            <select
              id="filter-available"
              value={availability}
              onChange={(e) =>
                setAvailability(e.target.value as 'all' | 'true' | 'false')
              }
            >
              <option value="all">Todos</option>
              <option value="true">Disponibles</option>
              <option value="false">No disponibles</option>
            </select>
          </div>

          <div className="actions-row">
            <button type="submit" className="btn btn-primary">
              Filtrar
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={handleReset}
            >
              Limpiar
            </button>
          </div>
        </form>
      </div>

      <ErrorBanner error={error} onDismiss={() => setError(null)} />

      {loading ? (
        <div className="card loading-card">Cargando catálogo desde la API...</div>
      ) : products.length === 0 ? (
        <div className="card loading-card">
          <p>No se encontraron productos con los filtros aplicados.</p>
        </div>
      ) : (
        <div className="product-grid">
          {products.map((product) => (
            <article key={product.id} className="card product-card">
              <div>
                <div className="product-meta">
                  <span>{product.category || 'General'}</span>
                  <code>{product.sku}</code>
                </div>
                <h3>{product.name}</h3>
                <p className="product-desc">
                  {product.description || 'Sin descripción registrada.'}
                </p>
              </div>

              <div>
                <div className="product-meta" style={{ marginBottom: 10 }}>
                  <span className="price">${Number(product.price).toFixed(2)}</span>
                  <span
                    className={`badge ${
                      product.isAvailable && product.stock > 0
                        ? 'badge-ok'
                        : 'badge-off'
                    }`}
                  >
                    {product.isAvailable
                      ? `Stock: ${product.stock}`
                      : 'No disponible'}
                  </span>
                </div>

                <Link
                  to={`/products/${product.id}`}
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%' }}
                >
                  Ver detalle y pedir
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
