import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Filter,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { CategoryVisual } from '../components/marketplace/CategoryVisual.jsx';
import { StarRating } from '../components/marketplace/StarRating.jsx';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Select,
  SkeletonCard,
} from '../components/ui/index.js';
import { discountPercent, formatINR } from '../lib/format.js';
import { productsApi } from '../services/productsApi.js';
import { useCartStore } from '../store/cartStore.js';

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest First' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'rating', label: 'Top Rated' },
];

export function MarketplacePage() {
  const addItem = useCartStore((s) => s.addItem);
  const mutatingId = useCartStore((s) => s.mutatingId);

  const [categories, setCategories] = useState([]);
  const [cropTags, setCropTags] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [filters, setFilters] = useState({
    category: '',
    crop: '',
    minPrice: '',
    maxPrice: '',
    sort: 'newest',
    page: 1,
  });

  // Debounce search text
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQ(searchInput.trim());
      setFilters((prev) => ({ ...prev, page: 1 }));
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    productsApi
      .getCategories()
      .then((res) => setCategories(res.data.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    productsApi
      .getProducts({
        page: filters.page,
        limit: 9,
        q: debouncedQ || undefined,
        category: filters.category || undefined,
        crop: filters.crop || undefined,
        minPrice: filters.minPrice || undefined,
        maxPrice: filters.maxPrice || undefined,
        sort: filters.sort,
      })
      .then((res) => {
        if (!active) return;
        setProducts(res.data.products || []);
        setCropTags(res.data.cropTags || []);
        setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load products.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [filters, debouncedQ]);

  const updateFilter = (key, value) => {
    setFilters((prev) => ({ ...prev, [key]: value, page: 1 }));
  };

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedQ('');
    setFilters({
      category: '',
      crop: '',
      minPrice: '',
      maxPrice: '',
      sort: 'newest',
      page: 1,
    });
  };

  const activeFilterCount = [
    filters.category,
    filters.crop,
    filters.minPrice,
    filters.maxPrice,
  ].filter(Boolean).length;

  const filterControls = (
    <div className="space-y-5">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-stone-500 mb-2.5">
          Category
        </h3>
        <div className="space-y-1">
          <button
            type="button"
            onClick={() => updateFilter('category', '')}
            className={[
              'w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors',
              !filters.category
                ? 'bg-forest-800 text-white'
                : 'text-stone-700 hover:bg-stone-100',
            ].join(' ')}
          >
            <span>All Inputs</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => updateFilter('category', cat.slug)}
              className={[
                'w-full flex items-center justify-between rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                filters.category === cat.slug
                  ? 'bg-forest-800 text-white'
                  : 'text-stone-700 hover:bg-stone-100',
              ].join(' ')}
            >
              <span>{cat.name}</span>
              <span
                className={[
                  'text-xs font-semibold rounded-full px-2 py-0.5',
                  filters.category === cat.slug
                    ? 'bg-forest-700 text-forest-50'
                    : 'bg-stone-200/80 text-stone-600',
                ].join(' ')}
              >
                {cat.productCount}
              </span>
            </button>
          ))}
        </div>
      </div>

      <Select
        label="Crop tag"
        value={filters.crop}
        onChange={(e) => updateFilter('crop', e.target.value)}
        options={[
          { value: '', label: 'All Crops' },
          ...cropTags.map((tag) => ({
            value: tag,
            label: tag.charAt(0).toUpperCase() + tag.slice(1),
          })),
        ]}
      />

      <div>
        <label className="block text-sm font-medium text-stone-700 mb-1.5">
          Price range (₹)
        </label>
        <div className="grid grid-cols-2 gap-2">
          <Input
            type="number"
            min="0"
            placeholder="Min"
            value={filters.minPrice}
            onChange={(e) => updateFilter('minPrice', e.target.value)}
          />
          <Input
            type="number"
            min="0"
            placeholder="Max"
            value={filters.maxPrice}
            onChange={(e) => updateFilter('maxPrice', e.target.value)}
          />
        </div>
      </div>

      {activeFilterCount > 0 || debouncedQ ? (
        <Button variant="outline" size="sm" fullWidth onClick={resetFilters}>
          Reset all filters
        </Button>
      ) : null}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge variant="primary" dot className="mb-2">
            Agri-Inputs Store
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            Trusted Farm Inputs
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Certified seeds, fertilizers, micronutrients, crop protection, and tools.
          </p>
        </div>

        <p className="text-sm font-medium text-stone-500">
          Showing <span className="font-bold text-stone-800">{pagination.total}</span> products
        </p>
      </div>

      {/* Search + Sort Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="flex-1">
          <Input
            leftIcon={Search}
            placeholder="Search seeds, brands, NPK, sprayer, soybean..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            rightSlot={
              searchInput ? (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search"
                  className="text-stone-400 hover:text-stone-700 p-1"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null
            }
          />
        </div>

        <div className="flex gap-2">
          <div className="w-48">
            <Select
              aria-label="Sort products"
              value={filters.sort}
              onChange={(e) => updateFilter('sort', e.target.value)}
              options={SORT_OPTIONS}
            />
          </div>
          <Button
            variant="outline"
            leftIcon={SlidersHorizontal}
            onClick={() => setFiltersOpen(true)}
            className="lg:hidden shrink-0"
          >
            Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden lg:block lg:col-span-3">
          <Card className="p-5 sticky top-24">
            <div className="flex items-center gap-2 mb-4 pb-3 border-b border-stone-100">
              <Filter className="h-4 w-4 text-forest-700" />
              <h2 className="text-sm font-bold text-stone-900">Filters</h2>
            </div>
            {filterControls}
          </Card>
        </aside>

        {/* Product Grid */}
        <div className="lg:col-span-9 space-y-6">
          {error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          ) : null}

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, idx) => (
                <SkeletonCard key={idx} />
              ))}
            </div>
          ) : products.length === 0 ? (
            <EmptyState
              icon={Search}
              title="No products match your filters"
              description="Try clearing your search term or expanding the price range."
              action={
                <Button variant="secondary" onClick={resetFilters}>
                  Reset filters
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {products.map((product) => {
                const off = discountPercent(product.price, product.mrp);
                const outOfStock = product.stock < 1;

                return (
                  <Card
                    key={product.id}
                    hover
                    className="flex flex-col overflow-hidden p-4"
                  >
                    <Link to={`/marketplace/${product.slug}`} className="block relative">
                      <CategoryVisual
                        slug={product.category?.slug}
                        label={product.category?.name}
                      />
                      {off > 0 ? (
                        <span className="absolute left-2.5 top-2.5 rounded-full bg-harvest-500 px-2 py-0.5 text-[11px] font-bold text-white shadow-sm">
                          {off}% OFF
                        </span>
                      ) : null}
                      {outOfStock ? (
                        <span className="absolute right-2.5 top-2.5 rounded-full bg-red-700 px-2 py-0.5 text-[11px] font-bold text-white">
                          Out of stock
                        </span>
                      ) : null}
                    </Link>

                    <div className="mt-3.5 flex-1 flex flex-col">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-forest-700">
                        {product.brand}
                      </p>

                      <Link
                        to={`/marketplace/${product.slug}`}
                        className="mt-1 line-clamp-2 text-sm font-bold text-stone-900 hover:text-forest-800 leading-snug"
                      >
                        {product.title}
                      </Link>

                      <div className="mt-2">
                        <StarRating value={product.ratingAvg} count={product.ratingCount} />
                      </div>

                      <div className="mt-2 flex flex-wrap gap-1">
                        {(product.cropTags || []).slice(0, 3).map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold capitalize text-stone-600"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <div className="mt-auto pt-4 flex items-end justify-between gap-2">
                        <div>
                          <div className="flex items-baseline gap-1.5">
                            <span className="text-lg font-extrabold text-stone-900">
                              {formatINR(product.price)}
                            </span>
                            {product.mrp > product.price ? (
                              <span className="text-xs text-stone-400 line-through">
                                {formatINR(product.mrp)}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[11px] text-stone-500">per {product.unit}</p>
                        </div>

                        <Button
                          size="sm"
                          disabled={outOfStock}
                          loading={mutatingId === product.id}
                          leftIcon={ShoppingCart}
                          onClick={() => addItem(product.id, 1, true)}
                        >
                          Add
                        </Button>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 ? (
            <div className="flex items-center justify-between pt-2">
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page <= 1}
                onClick={() =>
                  setFilters((prev) => ({ ...prev, page: Math.max(1, prev.page - 1) }))
                }
              >
                Previous
              </Button>
              <span className="text-sm font-medium text-stone-600">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() =>
                  setFilters((prev) => ({
                    ...prev,
                    page: Math.min(pagination.totalPages, prev.page + 1),
                  }))
                }
              >
                Next
              </Button>
            </div>
          ) : null}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {filtersOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden flex justify-end">
          <div
            className="fixed inset-0 bg-stone-950/50 backdrop-blur-sm"
            onClick={() => setFiltersOpen(false)}
          />
          <aside className="relative z-10 flex h-full w-80 max-w-[88vw] flex-col bg-white shadow-elevated">
            <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
              <h2 className="text-base font-bold text-stone-900">Filter Products</h2>
              <button
                type="button"
                onClick={() => setFiltersOpen(false)}
                className="rounded-lg p-1.5 text-stone-500 hover:bg-stone-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{filterControls}</div>
            <div className="border-t border-stone-200 p-4">
              <Button fullWidth onClick={() => setFiltersOpen(false)}>
                View {pagination.total} results
              </Button>
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
