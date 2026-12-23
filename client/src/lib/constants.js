export const ROLE_OPTIONS = [
  { value: 'farmer', label: 'Farmer' },
  { value: 'buyer', label: 'Buyer' },
];

export const ROLE_META = {
  farmer: {
    label: 'Farmer',
    badgeVariant: 'primary',
    description: 'Manage crops, landholdings, and direct market listings.',
  },
  buyer: {
    label: 'Buyer',
    badgeVariant: 'warning',
    description: 'Source fresh produce directly from verified farms.',
  },
  admin: {
    label: 'Admin',
    badgeVariant: 'info',
    description: 'Oversee platform accounts, verification, and system health.',
  },
};

export const LANGUAGE_OPTIONS = [
  { value: 'en', label: 'English (EN)', native: 'English' },
  { value: 'mr', label: 'Marathi (MR)', native: 'मराठी' },
  { value: 'hi', label: 'Hindi (HI)', native: 'हिन्दी' },
];

export const LANGUAGE_LABEL = {
  en: 'English',
  mr: 'मराठी',
  hi: 'हिन्दी',
};

export const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Chhattisgarh',
  'Gujarat',
  'Haryana',
  'Himachal Pradesh',
  'Jharkhand',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'Uttarakhand',
  'West Bengal',
].map((state) => ({ value: state, label: state }));
