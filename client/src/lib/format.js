export const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(Number(amount || 0));

export const formatDate = (value) => {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(value));
};

export const formatDateTime = (value) => {
  if (!value) return '—';
  return new Intl.DateTimeFormat('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
};

export const discountPercent = (price, mrp) => {
  if (!mrp || mrp <= price) return 0;
  return Math.round(((mrp - price) / mrp) * 100);
};

export const PRODUCE_CATEGORY_OPTIONS = [
  { value: 'grains', label: 'Grains & Cereals' },
  { value: 'oilseeds', label: 'Oilseeds' },
  { value: 'vegetables', label: 'Vegetables' },
  { value: 'fruits', label: 'Fruits' },
  { value: 'pulses', label: 'Pulses' },
  { value: 'cash_crops', label: 'Cash Crops' },
  { value: 'spices', label: 'Spices' },
];

export const PRODUCE_UNIT_OPTIONS = [
  { value: 'quintal', label: 'Quintal (100 kg)' },
  { value: 'tonne', label: 'Tonne (1000 kg)' },
  { value: 'kg', label: 'Kilogram (kg)' },
  { value: 'crate', label: 'Crate' },
  { value: 'bag', label: 'Bag' },
];

export const PRODUCE_GRADE_OPTIONS = [
  { value: 'A+', label: 'Grade A+ (Export)' },
  { value: 'A', label: 'Grade A (Premium)' },
  { value: 'B', label: 'Grade B (Standard)' },
  { value: 'FAQ', label: 'FAQ (Fair Avg Quality)' },
];

export const ORDER_STATUS_META = {
  placed: { label: 'Placed', variant: 'info' },
  confirmed: { label: 'Confirmed', variant: 'primary' },
  packed: { label: 'Packed', variant: 'warning' },
  shipped: { label: 'Shipped', variant: 'info' },
  delivered: { label: 'Delivered', variant: 'success' },
  cancelled: { label: 'Cancelled', variant: 'danger' },
};

export const OFFER_STATUS_META = {
  pending: { label: 'Pending', variant: 'warning' },
  countered: { label: 'Countered', variant: 'info' },
  accepted: { label: 'Accepted', variant: 'success' },
  rejected: { label: 'Rejected', variant: 'danger' },
  cancelled: { label: 'Cancelled', variant: 'neutral' },
};
