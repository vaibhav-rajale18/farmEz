import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CheckCircle2,
  MapPin,
  Plus,
  Sprout,
  Trash2,
} from 'lucide-react';
import { CategoryVisual } from '../components/marketplace/CategoryVisual.jsx';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Modal,
  Select,
  SkeletonCard,
} from '../components/ui/index.js';
import { INDIAN_STATES } from '../lib/constants.js';
import {
  PRODUCE_CATEGORY_OPTIONS,
  PRODUCE_GRADE_OPTIONS,
  PRODUCE_UNIT_OPTIONS,
  formatDate,
  formatINR,
} from '../lib/format.js';
import { extractFieldErrors } from '../schemas/auth.schema.js';
import { produceSchema } from '../schemas/sprint2.schema.js';
import { produceApi } from '../services/produceApi.js';
import { useAuthStore } from '../store/authStore.js';

const STEPS = [
  { id: 1, label: 'Crop Details' },
  { id: 2, label: 'Quantity & Pricing' },
  { id: 3, label: 'Harvest & Location' },
];

const STATUS_BADGE = {
  active: 'success',
  reserved: 'warning',
  sold: 'info',
  archived: 'neutral',
};

export function SellPage() {
  const user = useAuthStore((s) => s.user);
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [wizardOpen, setWizardOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [deleteTarget, setDeleteTarget] = useState(null);

  const initialForm = {
    cropName: '',
    variety: '',
    category: 'grains',
    quantity: '',
    unit: 'quintal',
    expectedPricePerUnit: '',
    grade: 'A',
    harvestDate: new Date().toISOString().slice(0, 10),
    district: user?.location?.district || '',
    state: user?.location?.state || 'Maharashtra',
    description: '',
  };

  const [form, setForm] = useState(initialForm);

  const loadListings = async () => {
    setLoading(true);
    try {
      const res = await produceApi.listProduce({ mine: true, limit: 48 });
      setListings(res.data.listings || []);
    } catch (err) {
      setError(err.message || 'Unable to load your listings.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadListings();
  }, []);

  const handleChange = (field) => (e) => {
    setForm((prev) => ({ ...prev, [field]: e.target.value }));
    if (fieldErrors[field]) setFieldErrors((prev) => ({ ...prev, [field]: undefined }));
    setError('');
  };

  const openWizard = () => {
    setForm({
      ...initialForm,
      district: user?.location?.district || '',
      state: user?.location?.state || 'Maharashtra',
    });
    setStep(1);
    setFieldErrors({});
    setError('');
    setWizardOpen(true);
  };

  const validateStep = (currentStep) => {
    const errs = {};
    if (currentStep === 1) {
      if (!form.cropName.trim() || form.cropName.trim().length < 2) {
        errs.cropName = 'Enter crop name (at least 2 characters)';
      }
    } else if (currentStep === 2) {
      if (!form.quantity || Number(form.quantity) <= 0) {
        errs.quantity = 'Enter quantity greater than 0';
      }
      if (!form.expectedPricePerUnit || Number(form.expectedPricePerUnit) < 1) {
        errs.expectedPricePerUnit = 'Enter expected price per unit';
      }
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handlePublish = async (e) => {
    e.preventDefault();
    setError('');

    const parsed = produceSchema.safeParse(form);
    if (!parsed.success) {
      setFieldErrors(extractFieldErrors(parsed.error));
      return;
    }

    setSubmitting(true);
    try {
      await produceApi.createProduce({
        cropName: parsed.data.cropName,
        variety: parsed.data.variety,
        category: parsed.data.category,
        quantity: parsed.data.quantity,
        unit: parsed.data.unit,
        expectedPricePerUnit: parsed.data.expectedPricePerUnit,
        grade: parsed.data.grade,
        harvestDate: parsed.data.harvestDate,
        location: {
          district: parsed.data.district,
          state: parsed.data.state,
        },
        description: parsed.data.description,
      });
      setWizardOpen(false);
      await loadListings();
    } catch (err) {
      setError(err.message || 'Could not publish harvest listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await produceApi.deleteProduce(deleteTarget.id);
      setDeleteTarget(null);
      await loadListings();
    } catch (err) {
      setError(err.message || 'Could not delete listing.');
      setDeleteTarget(null);
    }
  };

  const handleArchiveToggle = async (listing) => {
    const nextStatus = listing.status === 'archived' ? 'active' : 'archived';
    try {
      await produceApi.updateProduce(listing.id, { status: nextStatus });
      await loadListings();
    } catch (err) {
      setError(err.message || 'Failed to update status.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <Badge variant="primary" dot className="mb-2">
            Direct Harvest Exchange
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-stone-900">
            My Harvest Listings
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Publish your produce lots directly to verified buyers with zero middlemen.
          </p>
        </div>

        <Button leftIcon={Plus} onClick={openWizard}>
          Publish Harvest
        </Button>
      </div>

      {error && !wizardOpen ? (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* Multi-step Publish Form Modal */}
      <Modal
        open={wizardOpen}
        onClose={() => setWizardOpen(false)}
        title="Publish Harvest Lot"
        description="Complete all 3 steps to list your produce on the exchange."
        size="lg"
      >
        <div className="mb-6 flex items-center gap-2">
          {STEPS.map((s, idx) => (
            <div key={s.id} className="flex flex-1 items-center gap-2">
              <div
                className={[
                  'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                  step >= s.id
                    ? 'bg-forest-800 text-white'
                    : 'bg-stone-200 text-stone-600',
                ].join(' ')}
              >
                {step > s.id ? <CheckCircle2 className="h-4 w-4" /> : s.id}
              </div>
              <span
                className={[
                  'text-xs font-semibold hidden sm:inline',
                  step >= s.id ? 'text-forest-900' : 'text-stone-400',
                ].join(' ')}
              >
                {s.label}
              </span>
              {idx < STEPS.length - 1 ? (
                <div
                  className={[
                    'h-0.5 flex-1 rounded-full',
                    step > s.id ? 'bg-forest-700' : 'bg-stone-200',
                  ].join(' ')}
                />
              ) : null}
            </div>
          ))}
        </div>

        {error ? (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        ) : null}

        <form onSubmit={handlePublish} className="space-y-4">
          {step === 1 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Crop name"
                  placeholder="e.g. Soybean, Onion, Grapes"
                  value={form.cropName}
                  onChange={handleChange('cropName')}
                  error={fieldErrors.cropName}
                  required
                />
                <Input
                  label="Variety"
                  placeholder="e.g. JS-335, N-53, Thompson"
                  value={form.variety}
                  onChange={handleChange('variety')}
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Select
                  label="Category"
                  options={PRODUCE_CATEGORY_OPTIONS}
                  value={form.category}
                  onChange={handleChange('category')}
                  required
                />
                <Select
                  label="Quality grade"
                  options={PRODUCE_GRADE_OPTIONS}
                  value={form.grade}
                  onChange={handleChange('grade')}
                  required
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-sm font-medium text-stone-700">
                  Quality notes / description
                </label>
                <textarea
                  rows={3}
                  placeholder="Moisture level, grading size, packaging, pickup availability..."
                  value={form.description}
                  onChange={handleChange('description')}
                  className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm focus:border-forest-700 focus:ring-2 focus:ring-forest-600/20"
                />
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="Available quantity"
                  type="number"
                  min="0.1"
                  step="0.1"
                  placeholder="e.g. 50"
                  value={form.quantity}
                  onChange={handleChange('quantity')}
                  error={fieldErrors.quantity}
                  required
                />
                <Select
                  label="Unit"
                  options={PRODUCE_UNIT_OPTIONS}
                  value={form.unit}
                  onChange={handleChange('unit')}
                  required
                />
              </div>

              <Input
                label={`Expected price per ${form.unit} (₹)`}
                type="number"
                min="1"
                placeholder="e.g. 4800"
                value={form.expectedPricePerUnit}
                onChange={handleChange('expectedPricePerUnit')}
                error={fieldErrors.expectedPricePerUnit}
                required
              />

              {form.quantity && form.expectedPricePerUnit ? (
                <div className="rounded-xl border border-forest-200 bg-forest-50 p-4 flex items-center justify-between">
                  <span className="text-sm font-medium text-forest-900">
                    Estimated gross lot value
                  </span>
                  <span className="text-lg font-extrabold text-forest-900">
                    {formatINR(Number(form.quantity) * Number(form.expectedPricePerUnit))}
                  </span>
                </div>
              ) : null}
            </div>
          ) : null}

          {step === 3 ? (
            <div className="space-y-4">
              <Input
                label="Harvest date"
                type="date"
                value={form.harvestDate}
                onChange={handleChange('harvestDate')}
                error={fieldErrors.harvestDate}
                required
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <Input
                  label="District"
                  value={form.district}
                  onChange={handleChange('district')}
                  error={fieldErrors.district}
                  required
                />
                <Select
                  label="State"
                  options={INDIAN_STATES}
                  value={form.state}
                  onChange={handleChange('state')}
                  error={fieldErrors.state}
                  required
                />
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-between border-t border-stone-100 pt-4 mt-4">
            {step > 1 ? (
              <Button
                variant="outline"
                leftIcon={ArrowLeft}
                onClick={() => setStep((s) => s - 1)}
              >
                Back
              </Button>
            ) : (
              <Button variant="ghost" onClick={() => setWizardOpen(false)}>
                Cancel
              </Button>
            )}

            {step < 3 ? (
              <Button
                rightIcon={ArrowRight}
                onClick={() => {
                  if (validateStep(step)) setStep((s) => s + 1);
                }}
              >
                Continue
              </Button>
            ) : (
              <Button type="submit" loading={submitting} leftIcon={CheckCircle2}>
                Publish Listing
              </Button>
            )}
          </div>
        </form>
      </Modal>

      {/* Listings Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : listings.length === 0 ? (
        <EmptyState
          icon={Sprout}
          title="No harvest listings yet"
          description="List your freshly harvested crop to start receiving direct price offers from buyers."
          action={
            <Button leftIcon={Plus} onClick={openWizard}>
              Publish your first lot
            </Button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {listings.map((item) => (
            <Card key={item.id} hover className="overflow-hidden">
              <div className="p-5 flex gap-4">
                <CategoryVisual slug={item.category} size="sm" className="shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-stone-900">
                        {item.cropName}
                        {item.variety ? (
                          <span className="font-medium text-stone-500"> · {item.variety}</span>
                        ) : null}
                      </h3>
                      <p className="text-xs text-stone-500 flex items-center gap-1 mt-0.5">
                        <MapPin className="h-3.5 w-3.5" />
                        {item.location.district}, {item.location.state}
                      </p>
                    </div>
                    <Badge variant={STATUS_BADGE[item.status] || 'neutral'} dot>
                      {item.status}
                    </Badge>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs bg-stone-50 rounded-xl p-3 border border-stone-100">
                    <div>
                      <span className="text-stone-500">Available</span>
                      <p className="font-bold text-stone-900">
                        {item.availableQty} / {item.quantity} {item.unit}
                      </p>
                    </div>
                    <div>
                      <span className="text-stone-500">Ask Price</span>
                      <p className="font-bold text-forest-800">
                        {formatINR(item.expectedPricePerUnit)} / {item.unit}
                      </p>
                    </div>
                    <div className="col-span-2 flex items-center gap-1 text-stone-500">
                      <Calendar className="h-3.5 w-3.5" />
                      <span>Harvest: {formatDate(item.harvestDate)} · Grade {item.grade}</span>
                    </div>
                  </div>

                  <div className="mt-3 flex items-center justify-end gap-2">
                    {item.status !== 'sold' ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleArchiveToggle(item)}
                      >
                        {item.status === 'archived' ? 'Reactivate' : 'Archive'}
                      </Button>
                    ) : null}
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={Trash2}
                      className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      onClick={() => setDeleteTarget(item)}
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        title="Delete harvest listing?"
        description="This permanently removes the lot from the exchange."
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setDeleteTarget(null)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDelete}>
              Delete
            </Button>
          </>
        }
      >
        <p className="text-sm text-stone-600">
          Are you sure you want to delete <strong>{deleteTarget?.cropName}</strong> (
          {deleteTarget?.variety})?
        </p>
      </Modal>
    </div>
  );
}
