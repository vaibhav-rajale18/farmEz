import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Minus,
  Plus,
  ShoppingCart,
} from 'lucide-react';
import { CategoryVisual } from '../components/marketplace/CategoryVisual.jsx';
import { StarRating } from '../components/marketplace/StarRating.jsx';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  SkeletonCard,
} from '../components/ui/index.js';
import { discountPercent, formatDate, formatINR } from '../lib/format.js';
import { extractFieldErrors } from '../schemas/auth.schema.js';
import { reviewSchema } from '../schemas/sprint2.schema.js';
import { productsApi } from '../services/productsApi.js';
import { useCartStore } from '../store/cartStore.js';

export function ProductDetailPage() {
  const { slug } = useParams();
  const addItem = useCartStore((s) => s.addItem);
  const mutatingId = useCartStore((s) => s.mutatingId);

  const [product, setProduct] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [quantity, setQuantity] = useState(1);

  const [reviewForm, setReviewForm] = useState({ rating: 5, title: '', comment: '' });
  const [reviewErrors, setReviewErrors] = useState({});
  const [reviewMsg, setReviewMsg] = useState('');
  const [reviewErr, setReviewErr] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setQuantity(1);

    productsApi
      .getProductBySlug(slug)
      .then(async (res) => {
        if (!active) return;
        const p = res.data.product;
        setProduct(p);
        const revRes = await productsApi.getReviews(p.id, { page: 1, limit: 20 });
        if (active) setReviews(revRes.data.reviews || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Product not found.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewMsg('');
    setReviewErr('');

    const parsed = reviewSchema.safeParse(reviewForm);
    if (!parsed.success) {
      setReviewErrors(extractFieldErrors(parsed.error));
      return;
    }

    setReviewErrors({});
    setSubmittingReview(true);

    try {
      const res = await productsApi.submitReview(product.id, parsed.data);
      const { ratingSummary } = res.data;
      setProduct((prev) => ({
        ...prev,
        ratingAvg: ratingSummary.ratingAvg,
        ratingCount: ratingSummary.ratingCount,
      }));
      const refreshed = await productsApi.getReviews(product.id, { page: 1, limit: 20 });
      setReviews(refreshed.data.reviews || []);
      setReviewForm({ rating: 5, title: '', comment: '' });
      setReviewMsg('Your review has been saved and product rating updated.');
    } catch (err) {
      setReviewErr(err.message || 'Could not submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (error || !product) {
    return (
      <EmptyState
        icon={AlertCircle}
        title="Product unavailable"
        description={error || 'This product may have been removed.'}
        action={
          <Link to="/marketplace">
            <Button variant="secondary" leftIcon={ArrowLeft}>
              Back to Marketplace
            </Button>
          </Link>
        }
      />
    );
  }

  const off = discountPercent(product.price, product.mrp);
  const specEntries = Object.entries(product.specs || {});
  const outOfStock = product.stock < 1;

  return (
    <div className="space-y-6">
      <Link
        to="/marketplace"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-forest-800 hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to Marketplace
      </Link>

      {/* Main Product Section */}
      <Card className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5">
            <CategoryVisual
              slug={product.category?.slug}
              label={product.category?.name}
              size="lg"
            />
          </div>

          <div className="md:col-span-7 flex flex-col">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">{product.category?.name}</Badge>
              <Badge variant="neutral">SKU: {product.sku}</Badge>
              {outOfStock ? (
                <Badge variant="danger" dot>
                  Out of stock
                </Badge>
              ) : product.stock <= 10 ? (
                <Badge variant="warning" dot>
                  Only {product.stock} left
                </Badge>
              ) : (
                <Badge variant="success" dot>
                  In stock ({product.stock})
                </Badge>
              )}
            </div>

            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-forest-700">
              {product.brand}
            </p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-extrabold text-stone-900 tracking-tight">
              {product.title}
            </h1>

            <div className="mt-3">
              <StarRating
                value={product.ratingAvg}
                count={product.ratingCount}
                size="md"
              />
            </div>

            <p className="mt-4 text-sm text-stone-600 leading-relaxed">
              {product.description}
            </p>

            {/* Crop Tags */}
            <div className="mt-4 flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold text-stone-500 mr-1">
                Suitable crops:
              </span>
              {(product.cropTags || []).map((tag) => (
                <Badge key={tag} variant="neutral" className="capitalize">
                  {tag}
                </Badge>
              ))}
            </div>

            {/* Price */}
            <div className="mt-6 rounded-2xl bg-stone-50 border border-stone-200 p-4">
              <div className="flex items-baseline gap-2.5 flex-wrap">
                <span className="text-3xl font-extrabold text-stone-900">
                  {formatINR(product.price)}
                </span>
                {product.mrp > product.price ? (
                  <span className="text-base text-stone-400 line-through">
                    {formatINR(product.mrp)}
                  </span>
                ) : null}
                {off > 0 ? <Badge variant="warning">Save {off}%</Badge> : null}
              </div>
              <p className="text-xs text-stone-500 mt-1">
                Inclusive of taxes · Sold per {product.unit}
              </p>
            </div>

            {/* Quantity Stepper + Add to Cart */}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center rounded-xl border border-stone-300 bg-white">
                <button
                  type="button"
                  disabled={outOfStock || quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="p-3 text-stone-600 hover:text-stone-900 disabled:opacity-40"
                  aria-label="Decrease quantity"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="min-w-[40px] text-center text-sm font-bold text-stone-900">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={outOfStock || quantity >= product.stock}
                  onClick={() => setQuantity((q) => Math.min(product.stock, q + 1))}
                  className="p-3 text-stone-600 hover:text-stone-900 disabled:opacity-40"
                  aria-label="Increase quantity"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <Button
                size="lg"
                disabled={outOfStock}
                loading={mutatingId === product.id}
                leftIcon={ShoppingCart}
                onClick={() => addItem(product.id, quantity, true)}
                className="flex-1 min-w-[200px]"
              >
                {outOfStock
                  ? 'Out of stock'
                  : `Add to Cart · ${formatINR(product.price * quantity)}`}
              </Button>
            </div>
          </div>
        </div>
      </Card>

      {/* Specs + Reviews */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-5 h-fit">
          <CardHeader>
            <CardTitle>Product Specifications</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            {specEntries.length === 0 ? (
              <p className="text-stone-500">No specifications listed.</p>
            ) : (
              specEntries.map(([key, val]) => (
                <div
                  key={key}
                  className="flex items-center justify-between gap-4 border-b border-stone-100 pb-2 last:border-b-0"
                >
                  <span className="text-stone-500">{key}</span>
                  <span className="font-semibold text-stone-900 text-right">
                    {String(val)}
                  </span>
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <div className="lg:col-span-7 space-y-5">
          {/* Review Form */}
          <Card>
            <CardHeader>
              <div>
                <CardTitle>Write or Update Your Review</CardTitle>
                <p className="text-xs text-stone-500 mt-0.5">
                  One review per account — resubmitting updates your previous rating.
                </p>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleReviewSubmit} className="space-y-4">
                {reviewErr ? (
                  <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    {reviewErr}
                  </div>
                ) : null}
                {reviewMsg ? (
                  <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>{reviewMsg}</span>
                  </div>
                ) : null}

                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">
                    Rating
                  </label>
                  <StarRating
                    size="lg"
                    interactive
                    value={reviewForm.rating}
                    onChange={(r) => setReviewForm((prev) => ({ ...prev, rating: r }))}
                  />
                </div>

                <Input
                  label="Headline (optional)"
                  placeholder="e.g. Great germination rate"
                  value={reviewForm.title}
                  onChange={(e) =>
                    setReviewForm((prev) => ({ ...prev, title: e.target.value }))
                  }
                  error={reviewErrors.title}
                />

                <div className="space-y-1.5">
                  <label className="block text-sm font-medium text-stone-700">
                    Your experience <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Share results across your crop, dosage tips, or packaging feedback..."
                    value={reviewForm.comment}
                    onChange={(e) =>
                      setReviewForm((prev) => ({ ...prev, comment: e.target.value }))
                    }
                    className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-forest-700 focus:ring-2 focus:ring-forest-600/20"
                  />
                  {reviewErrors.comment ? (
                    <p className="text-xs font-medium text-red-600">
                      {reviewErrors.comment}
                    </p>
                  ) : null}
                </div>

                <Button type="submit" loading={submittingReview}>
                  Submit review
                </Button>
              </form>
            </CardContent>
          </Card>

          {/* Reviews List */}
          <Card>
            <CardHeader>
              <CardTitle>Customer Reviews ({product.ratingCount})</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {reviews.length === 0 ? (
                <p className="text-sm text-stone-500">
                  No reviews yet. Be the first farmer to review this input!
                </p>
              ) : (
                reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="border-b border-stone-100 pb-4 last:border-b-0 last:pb-0"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-bold text-stone-900">
                          {rev.user?.name || 'FarmEZ User'}
                        </p>
                        <p className="text-xs text-stone-500">
                          {rev.user?.location?.district
                            ? `${rev.user.location.district}, ${rev.user.location.state} · `
                            : ''}
                          {formatDate(rev.createdAt)}
                        </p>
                      </div>
                      <StarRating value={rev.rating} />
                    </div>
                    {rev.title ? (
                      <p className="mt-2 text-sm font-semibold text-stone-800">
                        {rev.title}
                      </p>
                    ) : null}
                    <p className="mt-1 text-sm text-stone-600 leading-relaxed">
                      {rev.comment}
                    </p>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
