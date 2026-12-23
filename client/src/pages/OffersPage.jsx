import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  CheckCircle2,
  Handshake,
  X,
} from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  SkeletonCard,
} from '../components/ui/index.js';
import {
  OFFER_STATUS_META,
  formatDateTime,
  formatINR,
} from '../lib/format.js';
import { offersApi } from '../services/offersApi.js';
import { useAuthStore } from '../store/authStore.js';

export function OffersPage() {
  const user = useAuthStore((s) => s.user);
  const defaultTab = user?.role === 'buyer' ? 'sent' : 'received';

  const [tab, setTab] = useState(defaultTab);
  const [offers, setOffers] = useState([]);
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState(null);

  // Inline counter state
  const [counterOfferId, setCounterOfferId] = useState(null);
  const [counterPrice, setCounterPrice] = useState('');
  const [counterNote, setCounterNote] = useState('');

  const loadData = async (activeTab = tab) => {
    setLoading(true);
    setError('');
    try {
      if (activeTab === 'deals') {
        const res = await offersApi.listDeals();
        setDeals(res.data.deals || []);
      } else {
        const res = await offersApi.listOffers({ box: activeTab });
        setOffers(res.data.offers || []);
      }
    } catch (err) {
      setError(err.message || 'Unable to load negotiations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const handleRespond = async (offerId, payload) => {
    setBusyId(offerId);
    setError('');
    setNotice('');
    try {
      const res = await offersApi.respond(offerId, payload);
      if (res.data.deal) {
        setNotice(
          `Deal ${res.data.deal.dealNumber} confirmed! Listing available quantity updated atomically.`
        );
      } else {
        setNotice(`Offer updated (${res.data.offer.status}).`);
      }
      setCounterOfferId(null);
      setCounterPrice('');
      setCounterNote('');
      await loadData(tab);
    } catch (err) {
      setError(err.message || 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const tabs = [
    { id: 'received', label: 'Received Offers' },
    { id: 'sent', label: 'Sent Offers' },
    { id: 'deals', label: 'Confirmed Deals' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
          Offers & Deals Inbox
        </h1>
        <p className="mt-1 text-sm text-stone-500">
          Negotiate direct crop trades with instant accept, reject, or counter actions.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-200 pb-3">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => {
              setTab(item.id);
              setNotice('');
              setError('');
            }}
            className={[
              'rounded-xl px-4 py-2 text-sm font-semibold transition-colors',
              tab === item.id
                ? 'bg-forest-800 text-white shadow-sm'
                : 'bg-white text-stone-600 border border-stone-200 hover:bg-stone-100',
            ].join(' ')}
          >
            {item.label}
          </button>
        ))}
      </div>

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      ) : null}

      {error ? (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : tab === 'deals' ? (
        deals.length === 0 ? (
          <EmptyState
            icon={Handshake}
            title="No confirmed deals yet"
            description="When an offer or counter-offer is accepted, the confirmed deal appears here for both parties."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {deals.map((deal) => (
              <Card key={deal.id} className="p-5 space-y-3 border-emerald-200/80">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs font-bold text-forest-800">
                      {deal.dealNumber}
                    </p>
                    <h3 className="text-lg font-extrabold text-stone-900 mt-0.5">
                      {deal.cropName}
                    </h3>
                  </div>
                  <Badge variant="success" dot>
                    {deal.status}
                  </Badge>
                </div>

                <div className="grid grid-cols-2 gap-3 rounded-xl bg-stone-50 p-3 text-xs border border-stone-100">
                  <div>
                    <span className="text-stone-500">Quantity</span>
                    <p className="font-bold text-stone-900">
                      {deal.quantity} {deal.unit}
                    </p>
                  </div>
                  <div>
                    <span className="text-stone-500">Agreed Price</span>
                    <p className="font-bold text-stone-900">
                      {formatINR(deal.agreedPricePerUnit)}/{deal.unit}
                    </p>
                  </div>
                  <div>
                    <span className="text-stone-500">Farmer</span>
                    <p className="font-semibold text-stone-800">{deal.farmer?.name}</p>
                    <p className="text-stone-500">{deal.farmer?.phone}</p>
                  </div>
                  <div>
                    <span className="text-stone-500">Buyer</span>
                    <p className="font-semibold text-stone-800">{deal.buyer?.name}</p>
                    <p className="text-stone-500">{deal.buyer?.phone}</p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                  <span className="text-xs text-stone-500">
                    Confirmed {formatDateTime(deal.createdAt)}
                  </span>
                  <span className="text-lg font-extrabold text-forest-900">
                    {formatINR(deal.totalAmount)}
                  </span>
                </div>
              </Card>
            ))}
          </div>
        )
      ) : offers.length === 0 ? (
        <EmptyState
          icon={ArrowLeftRight}
          title={`No ${tab} offers`}
          description={
            tab === 'received'
              ? 'Buyer offers on your active harvest listings will show up here.'
              : 'Browse the Direct Harvest Exchange to send price offers to farmers.'
          }
        />
      ) : (
        <div className="space-y-4">
          {offers.map((offer) => {
            const meta = OFFER_STATUS_META[offer.status] || OFFER_STATUS_META.pending;
            const isFarmer = offer.farmer?.id === user?.id;
            const isBuyer = offer.buyer?.id === user?.id;
            const busy = busyId === offer.id;
            const effectivePrice =
              offer.status === 'countered' && offer.counterPricePerUnit
                ? offer.counterPricePerUnit
                : offer.offeredPricePerUnit;

            return (
              <Card key={offer.id} className="p-5 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-base font-bold text-stone-900">
                        {offer.listing?.cropName}
                        {offer.listing?.variety ? ` · ${offer.listing.variety}` : ''}
                      </h3>
                      <Badge variant={meta.variant} dot>
                        {meta.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-stone-500">
                      {isFarmer ? `From buyer: ${offer.buyer?.name}` : `To farmer: ${offer.farmer?.name}`}{' '}
                      · Updated {formatDateTime(offer.updatedAt)}
                    </p>
                  </div>

                  <div className="text-left sm:text-right">
                    <p className="text-xs text-stone-500">
                      {offer.quantity} {offer.listing?.unit} ×{' '}
                      {formatINR(effectivePrice)}
                    </p>
                    <p className="text-lg font-extrabold text-forest-900">
                      {formatINR(offer.quantity * effectivePrice)}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-stone-50 rounded-xl p-3.5 border border-stone-100">
                  <div>
                    <span className="font-semibold text-stone-500">Buyer Offer</span>
                    <p className="font-bold text-stone-900 mt-0.5">
                      {formatINR(offer.offeredPricePerUnit)}/{offer.listing?.unit}
                    </p>
                    {offer.message ? (
                      <p className="text-stone-600 mt-1 italic">“{offer.message}”</p>
                    ) : null}
                  </div>
                  <div>
                    <span className="font-semibold text-stone-500">
                      Ask / Counter Price
                    </span>
                    <p className="font-bold text-stone-900 mt-0.5">
                      Ask: {formatINR(offer.listing?.expectedPricePerUnit)}/
                      {offer.listing?.unit}
                      {offer.counterPricePerUnit ? (
                        <span className="ml-2 text-sky-700">
                          · Counter: {formatINR(offer.counterPricePerUnit)}
                        </span>
                      ) : null}
                    </p>
                    {offer.counterNote ? (
                      <p className="text-stone-600 mt-1 italic">“{offer.counterNote}”</p>
                    ) : null}
                  </div>
                </div>

                {/* Inline Counter Form */}
                {counterOfferId === offer.id ? (
                  <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-4 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Input
                        label={`Counter price per ${offer.listing?.unit} (₹)`}
                        type="number"
                        min="1"
                        value={counterPrice}
                        onChange={(e) => setCounterPrice(e.target.value)}
                      />
                      <Input
                        label="Note (optional)"
                        placeholder="e.g. Pickup at farm gate"
                        value={counterNote}
                        onChange={(e) => setCounterNote(e.target.value)}
                      />
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setCounterOfferId(null)}
                      >
                        Cancel
                      </Button>
                      <Button
                        size="sm"
                        loading={busy}
                        disabled={!counterPrice || Number(counterPrice) < 1}
                        onClick={() =>
                          handleRespond(offer.id, {
                            action: 'counter',
                            counterPricePerUnit: Number(counterPrice),
                            counterNote,
                          })
                        }
                      >
                        Send Counter Offer
                      </Button>
                    </div>
                  </div>
                ) : null}

                {/* Action buttons */}
                <div className="flex flex-wrap justify-end gap-2">
                  {isFarmer && offer.status === 'pending' ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        leftIcon={X}
                        disabled={busy}
                        onClick={() => handleRespond(offer.id, { action: 'reject' })}
                      >
                        Reject
                      </Button>
                      <Button
                        size="sm"
                        variant="secondary"
                        leftIcon={ArrowLeftRight}
                        disabled={busy}
                        onClick={() => {
                          setCounterOfferId(offer.id);
                          setCounterPrice(
                            String(
                              Math.round(
                                (offer.offeredPricePerUnit +
                                  (offer.listing?.expectedPricePerUnit ||
                                    offer.offeredPricePerUnit)) /
                                  2
                              )
                            )
                          );
                          setCounterNote('');
                        }}
                      >
                        Counter
                      </Button>
                      <Button
                        size="sm"
                        leftIcon={Check}
                        loading={busy}
                        onClick={() => handleRespond(offer.id, { action: 'accept' })}
                      >
                        Accept Deal
                      </Button>
                    </>
                  ) : null}

                  {isBuyer && offer.status === 'countered' ? (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busy}
                        onClick={() => handleRespond(offer.id, { action: 'cancel' })}
                      >
                        Cancel Offer
                      </Button>
                      <Button
                        size="sm"
                        leftIcon={Check}
                        loading={busy}
                        onClick={() => handleRespond(offer.id, { action: 'accept' })}
                      >
                        Accept Counter ({formatINR(offer.counterPricePerUnit)})
                      </Button>
                    </>
                  ) : null}

                  {isBuyer && offer.status === 'pending' ? (
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busy}
                      onClick={() => handleRespond(offer.id, { action: 'cancel' })}
                    >
                      Cancel Offer
                    </Button>
                  ) : null}

                  {offer.status === 'accepted' ? (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => setTab('deals')}
                    >
                      View Confirmed Deal
                    </Button>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
