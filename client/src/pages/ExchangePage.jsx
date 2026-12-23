import { useEffect, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Handshake,
  MapPin,
  Search,
  ShoppingBasket,
} from 'lucide-react';
import { CategoryVisual } from '../components/marketplace/CategoryVisual.jsx';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  Modal,
  Select,
  SkeletonCard,
} from '../components/ui/index.js';
import {
  PRODUCE_CATEGORY_OPTIONS,
  formatDate,
  formatINR,
} from '../lib/format.js';
import { extractFieldErrors } from '../schemas/auth.schema.js';
import { offerSchema } from '../schemas/sprint2.schema.js';
import { offersApi } from '../services/offersApi.js';
import { produceApi } from '../services/produceApi.js';
import { useAuthStore } from '../store/authStore.js';

export function ExchangePage() {
  const user = useAuthStore((s) => s.user);
  const canOffer = user?.role === 'buyer' || user?.role === 'admin';

  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQ, setDebouncedQ] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('newest');
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Offer modal state
  const [selectedListing, setSelectedListing] = useState(null);
  const [offerForm, setOfferForm] = useState({
    offeredPricePerUnit: '',
    quantity: '',
    message: '',
  });
  const [offerErrors, setOfferErrors] = useState({});
  const [offerApiErr, setOfferApiErr] = useState('');
  const [submittingOffer, setSubmittingOffer] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQ(searchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    produceApi
      .listProduce({
        q: debouncedQ || undefined,
        category: category || undefined,
        sort,
        status: 'active',
        limit: 24,
      })
      .then((res) => {
        if (active) setListings(res.data.listings || []);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load harvest listings.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [debouncedQ, category, sort]);

  const openOfferModal = (listing) => {
    setSelectedListing(listing);
    setOfferForm({
      offeredPricePerUnit: String(listing.expectedPricePerUnit),
      quantity: String(Math.min(10, listing.availableQty)),
      message: '',
    });
    setOfferErrors({});
    setOfferApiErr('');
  };

  const handleSubmitOffer = async (e) => {
    e.preventDefault();
    setOfferApiErr('');

    const parsed = offerSchema.safeParse(offerForm);
    if (!parsed.success) {
      setOfferErrors(extractFieldErrors(parsed.error));
      return;
    }

    if (parsed.data.quantity > selectedListing.availableQty) {
      setOfferErrors({
        quantity: `Maximum available quantity is ${selectedListing.availableQty} ${selectedListing.unit}`,
      });
      return;
    }

    setOfferErrors({});
    setSubmittingOffer(true);
    try {
      await offersApi.createOffer({
        listingId: selectedListing.id,
        ...parsed.data,
      });
      setSelectedListing(null);
      setSuccessMsg('Offer sent! Track negotiation status in the Offers inbox.');
    } catch (err) {
      setOfferApiErr(err.message || 'Could not submit offer.');
    } finally {
      setSubmittingOffer(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <Badge variant="warning" dot className="mb-2">
          Direct Farm-to-Buyer
        </Badge>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
          Direct Harvest Exchange
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Discover verified crop lots directly from Maharashtra farmers and negotiate fair prices.
        </p>
      </div>

      {successMsg ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      ) : null}

      {error ? (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Filter Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-6">
          <Input
            leftIcon={Search}
            placeholder="Search crop, variety, or district (e.g. Nashik, Onion)..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>
        <div className="sm:col-span-3">
          <Select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            options={[{ value: '', label: 'All Categories' }, ...PRODUCE_CATEGORY_OPTIONS]}
          />
        </div>
        <div className="sm:col-span-3">
          <Select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            options={[
              { value: 'newest', label: 'Newest Listings' },
              { value: 'price_asc', label: 'Price: Low to High' },
              { value: 'price_desc', label: 'Price: High to Low' },
              { value: 'qty_desc', label: 'Largest Lots' },
            ]}
          />
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : listings.length === 0 ? (
        <EmptyState
          icon={ShoppingBasket}
          title="No active harvest lots found"
          description="Try clearing your search or checking back soon for newly listed harvests."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {listings.map((item) => {
            const isOwn = item.farmer?.id === user?.id;
            return (
              <Card key={item.id} hover className="flex flex-col p-4">
                <div className="relative">
                  <CategoryVisual slug={item.category} label={`Grade ${item.grade}`} />
                  <span className="absolute right-2.5 top-2.5">
                    <Badge variant="success" dot>
                      {item.availableQty} {item.unit}
                    </Badge>
                  </span>
                </div>

                <div className="mt-3.5 flex-1 flex flex-col">
                  <h3 className="text-base font-bold text-stone-900">
                    {item.cropName}
                    {item.variety ? (
                      <span className="font-normal text-stone-500"> · {item.variety}</span>
                    ) : null}
                  </h3>

                  <p className="mt-1 text-xs text-stone-500 flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-forest-700" />
                    {item.location.district}, {item.location.state}
                  </p>
                  <p className="mt-0.5 text-xs text-stone-500 flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Harvested {formatDate(item.harvestDate)} · {item.farmer?.name}
                  </p>

                  {item.description ? (
                    <p className="mt-2.5 text-xs text-stone-600 line-clamp-2 leading-relaxed">
                      {item.description}
                    </p>
                  ) : null}

                  <div className="mt-auto pt-4 flex items-end justify-between gap-2 border-t border-stone-100">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-stone-400">
                        Expected Price
                      </p>
                      <p className="text-lg font-extrabold text-forest-900">
                        {formatINR(item.expectedPricePerUnit)}
                        <span className="text-xs font-medium text-stone-500">
                          /{item.unit}
                        </span>
                      </p>
                    </div>

                    {canOffer && !isOwn ? (
                      <Button
                        size="sm"
                        variant="accent"
                        leftIcon={Handshake}
                        onClick={() => openOfferModal(item)}
                      >
                        Make Offer
                      </Button>
                    ) : isOwn ? (
                      <Badge variant="neutral">Your lot</Badge>
                    ) : (
                      <Badge variant="neutral">Buyers only</Badge>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Make Offer Modal */}
      <Modal
        open={Boolean(selectedListing)}
        onClose={() => setSelectedListing(null)}
        title={`Make an Offer — ${selectedListing?.cropName || ''}`}
        description={
          selectedListing
            ? `${selectedListing.availableQty} ${selectedListing.unit} available · Asking ${formatINR(selectedListing.expectedPricePerUnit)}/${selectedListing.unit}`
            : ''
        }
      >
        <form onSubmit={handleSubmitOffer} className="space-y-4">
          {offerApiErr ? (
            <div className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {offerApiErr}
            </div>
          ) : null}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Input
              label={`Offer price per ${selectedListing?.unit} (₹)`}
              type="number"
              min="1"
              value={offerForm.offeredPricePerUnit}
              onChange={(e) =>
                setOfferForm((prev) => ({
                  ...prev,
                  offeredPricePerUnit: e.target.value,
                }))
              }
              error={offerErrors.offeredPricePerUnit}
              required
            />
            <Input
              label={`Quantity (${selectedListing?.unit})`}
              type="number"
              min="0.1"
              step="0.1"
              max={selectedListing?.availableQty}
              value={offerForm.quantity}
              onChange={(e) =>
                setOfferForm((prev) => ({ ...prev, quantity: e.target.value }))
              }
              error={offerErrors.quantity}
              required
            />
          </div>

          {offerForm.offeredPricePerUnit && offerForm.quantity ? (
            <div className="rounded-xl bg-forest-50 border border-forest-200 px-4 py-3 flex justify-between items-center text-sm">
              <span className="font-medium text-forest-900">Total Offer Value</span>
              <span className="text-lg font-extrabold text-forest-900">
                {formatINR(
                  Number(offerForm.offeredPricePerUnit) * Number(offerForm.quantity)
                )}
              </span>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-stone-700">
              Message to farmer (optional)
            </label>
            <textarea
              rows={3}
              placeholder="Pickup timeline, transport details, moisture testing..."
              value={offerForm.message}
              onChange={(e) =>
                setOfferForm((prev) => ({ ...prev, message: e.target.value }))
              }
              className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm focus:border-forest-700 focus:ring-2 focus:ring-forest-600/20"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setSelectedListing(null)}>
              Cancel
            </Button>
            <Button type="submit" loading={submittingOffer} leftIcon={Handshake}>
              Send Offer
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
