import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const validateAdminSeedPassword = (value) => {
  if (!value) {
    return 'SEED_ADMIN_PASSWORD is missing in server/.env. Refusing to seed.';
  }
  if (value.length < 8) {
    return 'SEED_ADMIN_PASSWORD must be at least 8 characters long. Refusing to seed.';
  }
  if (!/[A-Za-z]/.test(value)) {
    return 'SEED_ADMIN_PASSWORD must contain at least one letter. Refusing to seed.';
  }
  if (!/\d/.test(value)) {
    return 'SEED_ADMIN_PASSWORD must contain at least one number. Refusing to seed.';
  }
  return null;
};

const adminSeedPassword = process.env.SEED_ADMIN_PASSWORD;
const passwordError = validateAdminSeedPassword(adminSeedPassword);
if (passwordError) {
  console.error(`[seed] Error: ${passwordError}`);
  process.exit(1);
}

const [{ default: mongoose }, { connectDB, disconnectDB }, models] = await Promise.all([
  import('mongoose'),
  import('../config/db.js'),
  import('../models/index.js'),
]);

const {
  Category,
  FarmExpense,
  FarmRevenue,
  MandiPrice,
  Offer,
  ProduceListing,
  Product,
  Review,
  User,
} = models;

const DEMO_USERS = [
  {
    name: 'Ramesh Patil',
    email: 'farmer@farmez.demo',
    phone: '9876543210',
    password: 'Farmer@1234',
    role: 'farmer',
    location: { district: 'Nashik', state: 'Maharashtra' },
    landSizeAcres: 12.5,
    preferredLanguage: 'mr',
  },
  {
    name: 'Ananya Deshmukh',
    email: 'buyer@farmez.demo',
    phone: '9876543211',
    password: 'Buyer@1234',
    role: 'buyer',
    location: { district: 'Pune', state: 'Maharashtra' },
    landSizeAcres: 0,
    preferredLanguage: 'en',
  },
  {
    name: 'Vikram Kulkarni',
    email: 'admin@farmez.demo',
    phone: '9876543212',
    password: adminSeedPassword,
    role: 'admin',
    location: { district: 'Nagpur', state: 'Maharashtra' },
    landSizeAcres: 0,
    preferredLanguage: 'hi',
  },
];

const CATEGORIES = [
  {
    name: 'Seeds',
    slug: 'seeds',
    icon: 'Sprout',
    description: 'Certified high-yield hybrid and open-pollinated seeds suited for Indian climates.',
  },
  {
    name: 'Fertilizers',
    slug: 'fertilizers',
    icon: 'FlaskConical',
    description: 'Balanced NPK, urea, DAP, and organic soil nutrition for every growth stage.',
  },
  {
    name: 'Micronutrients',
    slug: 'micronutrients',
    icon: 'Droplets',
    description: 'Chelated zinc, boron, iron, and bio-stimulants to prevent deficiency stress.',
  },
  {
    name: 'Crop Protection',
    slug: 'crop-protection',
    icon: 'ShieldCheck',
    description: 'Bio-pesticides, fungicides, and targeted pest-management formulations.',
  },
  {
    name: 'Farm Tools',
    slug: 'farm-tools',
    icon: 'Wrench',
    description: 'Durable sprayers, pruning shears, irrigation kits, and field equipment.',
  },
];

const PRODUCTS = [
  // Seeds (4)
  {
    sku: 'FEZ-SD-001',
    slug: 'mahyco-js-335-soybean-seeds',
    title: 'Mahyco JS-335 High-Yield Soybean Seeds',
    categorySlug: 'seeds',
    brand: 'Mahyco',
    price: 2150,
    mrp: 2450,
    stock: 48,
    unit: '30 kg bag',
    cropTags: ['soybean'],
    description: 'Early-maturing, lodging-tolerant soybean variety ideal for Kharif sowing across Vidarbha and Marathwada.',
    specs: { Germination: '90% min', Duration: '95-100 days', Season: 'Kharif', Origin: 'Jalna, MH' },
  },
  {
    sku: 'FEZ-SD-002',
    slug: 'nashik-red-n53-onion-seeds',
    title: 'Nashik Red N-53 Hybrid Onion Seeds',
    categorySlug: 'seeds',
    brand: 'Nuziveedu',
    price: 1280,
    mrp: 1500,
    stock: 60,
    unit: '500 g pouch',
    cropTags: ['onion'],
    description: 'Deep red globular bulbs with uniform size, strong pungency, and reliable Kharif performance.',
    specs: { Germination: '85% min', BulbColor: 'Deep Red', Maturity: '100-110 days', Season: 'Kharif' },
  },
  {
    sku: 'FEZ-SD-003',
    slug: 'hd-2967-wheat-certified-seeds',
    title: 'HD-2967 Certified Wheat Seeds',
    categorySlug: 'seeds',
    brand: 'Kaveri Seeds',
    price: 1680,
    mrp: 1920,
    stock: 35,
    unit: '40 kg bag',
    cropTags: ['wheat'],
    description: 'Rust-resistant Rabi wheat cultivar known for bold amber grains and superior chapati quality.',
    specs: { Germination: '92% min', Maturity: '135-145 days', Season: 'Rabi', Protein: '12.4%' },
  },
  {
    sku: 'FEZ-SD-004',
    slug: 'rashi-659-bg-cotton-seeds',
    title: 'Rashi 659 Bt Cotton Hybrid Seeds',
    categorySlug: 'seeds',
    brand: 'Rasi Seeds',
    price: 864,
    mrp: 900,
    stock: 95,
    unit: '475 g packet',
    cropTags: ['cotton'],
    description: 'Big-boll cotton hybrid with strong sucking-pest tolerance and easy picking.',
    specs: { BollWeight: '5.5-6.0 g', StapleLength: '29 mm', Duration: '150-160 days', Season: 'Kharif' },
  },

  // Fertilizers (3)
  {
    sku: 'FEZ-FT-001',
    slug: 'iffco-nano-urea-liquid-500ml',
    title: 'IFFCO Nano Urea Liquid Fertilizer',
    categorySlug: 'fertilizers',
    brand: 'IFFCO',
    price: 240,
    mrp: 260,
    stock: 150,
    unit: '500 ml bottle',
    cropTags: ['wheat', 'soybean', 'cotton', 'sugarcane', 'onion'],
    description: 'Foliar nano-nitrogen equivalent to one 45 kg bag of conventional urea with high absorption efficiency.',
    specs: { Nitrogen: '4% w/v', Dosage: '2-4 ml/L water', Application: 'Foliar Spray', Form: 'Liquid' },
  },
  {
    sku: 'FEZ-FT-002',
    slug: 'coromandel-gromor-19-19-19-npk',
    title: 'Coromandel Gromor 19:19:19 Water Soluble NPK',
    categorySlug: 'fertilizers',
    brand: 'Coromandel',
    price: 155,
    mrp: 195,
    stock: 120,
    unit: '1 kg pouch',
    cropTags: ['grapes', 'onion', 'sugarcane', 'soybean'],
    description: '100% water-soluble balanced fertilizer for drip fertigation and rapid vegetative growth.',
    specs: { Composition: '19-19-19 NPK', Solubility: '100%', Method: 'Drip / Foliar', ChlorideFree: 'Yes' },
  },
  {
    sku: 'FEZ-FT-003',
    slug: 'kisan-vermicompost-enriched-40kg',
    title: 'Enriched Organic Vermicompost Manure',
    categorySlug: 'fertilizers',
    brand: 'Sahyadri Agro',
    price: 490,
    mrp: 620,
    stock: 72,
    unit: '40 kg bag',
    cropTags: ['grapes', 'onion', 'sugarcane', 'wheat', 'soybean'],
    description: 'Microbe-rich organic soil conditioner improving water retention, root aeration, and humus levels.',
    specs: { OrganicCarbon: '14%+', Moisture: '18-22%', PH: '6.8-7.2', Certification: 'Organic' },
  },

  // Micronutrients (3)
  {
    sku: 'FEZ-MN-001',
    slug: 'aries-agromin-max-chelated-zinc',
    title: 'Aries Chelamin Plus Chelated Zinc (EDTA)',
    categorySlug: 'micronutrients',
    brand: 'Aries Agro',
    price: 680,
    mrp: 790,
    stock: 54,
    unit: '500 g jar',
    cropTags: ['soybean', 'wheat', 'cotton', 'onion'],
    description: 'EDTA-chelated zinc micronutrient that quickly resolves leaf yellowing and stunted internodes.',
    specs: { ZincContent: '12% Zn-EDTA', Dosage: '0.5 g/L water', Compatibility: 'Most pesticides', Form: 'Powder' },
  },
  {
    sku: 'FEZ-MN-002',
    slug: 'solubor-boron-20-percent',
    title: 'Solubor Boron 20% Flowering Booster',
    categorySlug: 'micronutrients',
    brand: 'YaraVita',
    price: 540,
    mrp: 630,
    stock: 42,
    unit: '500 g pouch',
    cropTags: ['grapes', 'cotton', 'onion', 'soybean'],
    description: 'Fast-dissolving disodium octaborate supporting pollen viability, fruit setting, and bulb firmness.',
    specs: { Boron: '20% min', Dosage: '1 g/L water', Timing: 'Pre-bloom & fruit set', Form: 'Crystal' },
  },
  {
    sku: 'FEZ-MN-003',
    slug: 'sagarika-seaweed-extract-bio-stimulant',
    title: 'IFFCO Sagarika Seaweed Bio-Stimulant',
    categorySlug: 'micronutrients',
    brand: 'IFFCO',
    price: 465,
    mrp: 525,
    stock: 80,
    unit: '1 L bottle',
    cropTags: ['grapes', 'sugarcane', 'soybean', 'onion', 'wheat'],
    description: 'Natural red & brown seaweed extract enhancing stress tolerance, flowering, and grain filling.',
    specs: { Base: '28% Seaweed Extract', Dosage: '2 ml/L water', OrganicSafe: 'Yes', Form: 'Liquid' },
  },

  // Crop Protection (3)
  {
    sku: 'FEZ-CP-001',
    slug: 'neem-oil-10000ppm-organic-insecticide',
    title: 'Cold-Pressed Neem Oil 10,000 PPM Bio-Insecticide',
    categorySlug: 'crop-protection',
    brand: 'PJ Margo',
    price: 620,
    mrp: 750,
    stock: 64,
    unit: '1 L bottle',
    cropTags: ['cotton', 'onion', 'grapes', 'soybean'],
    description: 'Eco-safe botanical formulation effective against aphids, thrips, whiteflies, and mites.',
    specs: { Azadirachtin: '10,000 PPM', Dosage: '2-3 ml/L water', WaitingPeriod: 'None', SafeForBees: 'Yes' },
  },
  {
    sku: 'FEZ-CP-002',
    slug: 'trichoderma-viride-bio-fungicide',
    title: 'Trichoderma Viride Bio-Fungicide Powder',
    categorySlug: 'crop-protection',
    brand: 'T Stanes',
    price: 295,
    mrp: 350,
    stock: 90,
    unit: '1 kg pack',
    cropTags: ['soybean', 'onion', 'cotton', 'sugarcane'],
    description: 'Beneficial soil fungus protecting roots from wilt, damping-off, and root-rot pathogens.',
    specs: { SporeCount: '2x10^6 CFU/g', Use: 'Seed treatment / Drench', ShelfLife: '12 months', Form: 'WP Powder' },
  },
  {
    sku: 'FEZ-CP-003',
    slug: 'sticky-yellow-blue-insect-traps-25',
    title: 'Solar-Resistant Yellow & Blue Sticky Traps (Pack of 25)',
    categorySlug: 'crop-protection',
    brand: 'Barrix Agro',
    price: 380,
    mrp: 499,
    stock: 110,
    unit: '25 traps pack',
    cropTags: ['grapes', 'onion', 'cotton', 'soybean'],
    description: 'Non-toxic pheromone-free monitoring and mass-trapping sheets for thrips and whiteflies.',
    specs: { Quantity: '15 Yellow + 10 Blue', Size: '6 x 8 inch', Waterproof: 'Yes', Coverage: '1 Acre' },
  },

  // Farm Tools (3)
  {
    sku: 'FEZ-TL-001',
    slug: 'neptune-16l-battery-knapsack-sprayer',
    title: 'Neptune 16L Dual-Motor Battery Knapsack Sprayer',
    categorySlug: 'farm-tools',
    brand: 'Neptune',
    price: 3450,
    mrp: 4200,
    stock: 18,
    unit: 'unit',
    cropTags: ['grapes', 'cotton', 'onion', 'soybean', 'sugarcane'],
    description: 'Heavy-duty 12V/12Ah lithium-assisted sprayer delivering up to 6 hours of uniform mist coverage.',
    specs: { TankCapacity: '16 Litres', Battery: '12V 12Ah', Pressure: '110 PSI', Warranty: '1 Year' },
  },
  {
    sku: 'FEZ-TL-002',
    slug: 'falcon-bypass-grape-pruning-shears',
    title: 'Falcon Forged Bypass Grape Pruning Shears',
    categorySlug: 'farm-tools',
    brand: 'Falcon',
    price: 580,
    mrp: 720,
    stock: 44,
    unit: 'piece',
    cropTags: ['grapes'],
    description: 'Hardened carbon-steel blade with ergonomic cushion grip designed for clean orchard pruning.',
    specs: { Blade: 'High-Carbon Steel', CutCapacity: '20 mm', Length: '8 inch', SafetyLock: 'Yes' },
  },
  {
    sku: 'FEZ-TL-003',
    slug: 'digital-3in1-soil-ph-moisture-meter',
    title: 'Digital 3-in-1 Soil pH, Moisture & Light Meter',
    categorySlug: 'farm-tools',
    brand: 'AgriSense',
    price: 890,
    mrp: 1199,
    stock: 27,
    unit: 'piece',
    cropTags: ['wheat', 'soybean', 'onion', 'grapes', 'sugarcane', 'cotton'],
    description: 'Instant field testing probe helping schedule irrigation and lime/gypsum amendments accurately.',
    specs: { Functions: 'pH, Moisture, Sunlight', BatteryRequired: 'No', ProbeLength: '20 cm', Accuracy: '±0.2 pH' },
  },
];

const HARVEST_LISTINGS = [
  {
    cropName: 'Soybean',
    variety: 'JS-335',
    category: 'oilseeds',
    quantity: 45,
    availableQty: 45,
    unit: 'quintal',
    expectedPricePerUnit: 4850,
    grade: 'A+',
    harvestDate: new Date('2026-10-18'),
    location: { district: 'Latur', state: 'Maharashtra' },
    description: 'Machine-cleaned low-moisture (<11%) soybean lots directly from Kharif harvest. Ready for immediate weighing and dispatch.',
  },
  {
    cropName: 'Onion',
    variety: 'Nashik Red (N-53)',
    category: 'vegetables',
    quantity: 80,
    availableQty: 80,
    unit: 'quintal',
    expectedPricePerUnit: 2350,
    grade: 'A',
    harvestDate: new Date('2026-11-12'),
    location: { district: 'Nashik', state: 'Maharashtra' },
    description: 'Firm, cured red onions graded at 45-60 mm bulb size. Packed in breathable 50 kg mesh bags.',
  },
  {
    cropName: 'Wheat',
    variety: 'Lokwan',
    category: 'grains',
    quantity: 60,
    availableQty: 60,
    unit: 'quintal',
    expectedPricePerUnit: 2890,
    grade: 'A+',
    harvestDate: new Date('2026-04-05'),
    location: { district: 'Nagpur', state: 'Maharashtra' },
    description: 'Bright amber Lokwan wheat with zero admixture, stored in moisture-free raised godown.',
  },
  {
    cropName: 'Cotton',
    variety: 'Rashi 659 Long Staple',
    category: 'cash_crops',
    quantity: 35,
    availableQty: 35,
    unit: 'quintal',
    expectedPricePerUnit: 7450,
    grade: 'A',
    harvestDate: new Date('2026-11-28'),
    location: { district: 'Jalgaon', state: 'Maharashtra' },
    description: 'First-picking clean white cotton kapus with 29 mm staple length and strong lint recovery.',
  },
  {
    cropName: 'Grapes',
    variety: 'Thompson Seedless',
    category: 'fruits',
    quantity: 20,
    availableQty: 20,
    unit: 'tonne',
    expectedPricePerUnit: 62000,
    grade: 'A+',
    harvestDate: new Date('2026-12-20'),
    location: { district: 'Nashik', state: 'Maharashtra' },
    description: 'Export-grade crisp green seedless grapes (17+ Brix sweetness). Pre-cooling facility available near Niphad.',
  },
  {
    cropName: 'Sugarcane',
    variety: 'Co-86032',
    category: 'cash_crops',
    quantity: 120,
    availableQty: 120,
    unit: 'tonne',
    expectedPricePerUnit: 3350,
    grade: 'A',
    harvestDate: new Date('2026-12-10'),
    location: { district: 'Kolhapur', state: 'Maharashtra' },
    description: 'High-sucrose irrigated cane plot ready for bulk mill or jaggery unit procurement.',
  },
];

const recalcProductRating = async (productId) => {
  const [stats] = await Review.aggregate([
    { $match: { product: new mongoose.Types.ObjectId(productId) } },
    {
      $group: {
        _id: '$product',
        ratingAvg: { $avg: '$rating' },
        ratingCount: { $sum: 1 },
      },
    },
  ]);

  await Product.updateOne(
    { _id: productId },
    {
      $set: {
        ratingAvg: stats ? Math.round(stats.ratingAvg * 10) / 10 : 0,
        ratingCount: stats ? stats.ratingCount : 0,
      },
    }
  );
};

const seed = async () => {
  await connectDB();

  // 1. Seed Users (idempotent, preserving existing passwords)
  const usersByRole = {};
  for (const demo of DEMO_USERS) {
    let user = await User.findOne({ email: demo.email }).select('+password');
    if (!user) {
      user = await User.create(demo);
      console.log(`[seed] Created ${demo.role}: ${demo.email}`);
    } else {
      user.name = demo.name;
      user.phone = demo.phone;
      user.role = demo.role;
      user.location = demo.location;
      user.landSizeAcres = demo.landSizeAcres;
      user.preferredLanguage = demo.preferredLanguage;
      user.isActive = true;
      await user.save();
      console.log(`[seed] Updated ${demo.role}: ${demo.email} (password preserved)`);
    }
    usersByRole[demo.role] = user;
  }

  // 2. Seed Categories
  const categoryMap = new Map();
  for (const cat of CATEGORIES) {
    const doc = await Category.findOneAndUpdate(
      { slug: cat.slug },
      { $set: cat },
      { upsert: true, new: true, runValidators: true }
    );
    categoryMap.set(cat.slug, doc);
  }
  console.log(`[seed] Upserted ${CATEGORIES.length} categories`);

  // 3. Seed Products
  const productMap = new Map();
  for (const item of PRODUCTS) {
    const { categorySlug, ...fields } = item;
    const category = categoryMap.get(categorySlug);
    const doc = await Product.findOneAndUpdate(
      { sku: item.sku },
      { $set: { ...fields, category: category._id, isActive: true, images: [] } },
      { upsert: true, new: true, runValidators: true }
    );
    productMap.set(item.sku, doc);
  }
  console.log(`[seed] Upserted ${PRODUCTS.length} agri-input products`);

  // 4. Seed Sample Reviews + recalculate ratings
  const sampleReviews = [
    {
      sku: 'FEZ-SD-001',
      user: usersByRole.farmer._id,
      rating: 5,
      title: 'Excellent germination rate',
      comment: 'Sowed across 4 acres in Nashik and saw uniform emergence within 6 days.',
    },
    {
      sku: 'FEZ-SD-001',
      user: usersByRole.admin._id,
      rating: 4,
      title: 'Clean, graded seed lot',
      comment: 'Zero broken kernels in the 30 kg bag and properly moisture-sealed packaging.',
    },
    {
      sku: 'FEZ-FT-001',
      user: usersByRole.farmer._id,
      rating: 5,
      title: 'Saved transport & spraying time',
      comment: 'Easy to carry and mix in knapsack tank. Leaf greenness improved within a week.',
    },
    {
      sku: 'FEZ-TL-001',
      user: usersByRole.farmer._id,
      rating: 5,
      title: 'Battery lasts a full day',
      comment: 'Dual motor pressure easily covers orchard rows with even fine mist.',
    },
    {
      sku: 'FEZ-CP-001',
      user: usersByRole.buyer._id,
      rating: 4,
      title: 'Trusted organic input',
      comment: 'Clean cold-pressed smell and good emulsion when mixed with water.',
    },
  ];

  const affectedProducts = new Set();
  for (const rev of sampleReviews) {
    const product = productMap.get(rev.sku);
    if (!product) continue;
    await Review.findOneAndUpdate(
      { product: product._id, user: rev.user },
      {
        $set: { rating: rev.rating, title: rev.title, comment: rev.comment },
        $setOnInsert: { product: product._id, user: rev.user },
      },
      { upsert: true, new: true }
    );
    affectedProducts.add(product._id.toString());
  }

  for (const productId of affectedProducts) {
    await recalcProductRating(productId);
  }
  console.log(`[seed] Upserted ${sampleReviews.length} reviews & recalculated product ratings`);

  // 5. Seed Harvest Listings
  const listingsByCrop = {};
  for (const item of HARVEST_LISTINGS) {
    let listing = await ProduceListing.findOne({
      farmer: usersByRole.farmer._id,
      cropName: item.cropName,
      variety: item.variety,
    });
    if (!listing) {
      listing = await ProduceListing.create({
        farmer: usersByRole.farmer._id,
        ...item,
        status: 'active',
        images: [],
      });
    }
    listingsByCrop[item.cropName] = listing;
  }
  console.log(`[seed] Ensured ${HARVEST_LISTINGS.length} Maharashtra harvest listings`);

  // 6. Seed Sample Offers (idempotent)
  const onionListing = listingsByCrop.Onion;
  if (onionListing) {
    const exists = await Offer.findOne({
      listing: onionListing._id,
      buyer: usersByRole.buyer._id,
    });
    if (!exists) {
      await Offer.create({
        listing: onionListing._id,
        buyer: usersByRole.buyer._id,
        farmer: usersByRole.farmer._id,
        offeredPricePerUnit: 2200,
        quantity: 15,
        message: 'Can arrange pickup from Nashik mandi gate within 48 hours.',
        status: 'pending',
      });
    }
  }

  const soybeanListing = listingsByCrop.Soybean;
  if (soybeanListing) {
    const exists = await Offer.findOne({
      listing: soybeanListing._id,
      buyer: usersByRole.buyer._id,
    });
    if (!exists) {
      await Offer.create({
        listing: soybeanListing._id,
        buyer: usersByRole.buyer._id,
        farmer: usersByRole.farmer._id,
        offeredPricePerUnit: 4650,
        quantity: 10,
        message: 'Looking for moisture-tested JS-335 lot for Pune processing unit.',
        counterPricePerUnit: 4780,
        counterNote: 'Can do 4,780/quintal for immediate lift at farm gate.',
        status: 'countered',
      });
    }
  }
  console.log('[seed] Ensured sample buyer/farmer offers');

  // 7. Seed 35 days of realistic Maharashtra MandiPrice records (bulk upsert — fast & idempotent)
  const MANDI_SERIES = [
    { cropName: 'Onion', variety: 'Red N-53', marketName: 'Lasalgaon APMC', district: 'Nashik', base: 2300, unit: 'quintal' },
    { cropName: 'Onion', variety: 'Red', marketName: 'Pune Market Yard', district: 'Pune', base: 2450, unit: 'quintal' },
    { cropName: 'Onion', variety: 'Pol', marketName: 'Nashik APMC', district: 'Nashik', base: 2220, unit: 'quintal' },
    { cropName: 'Soybean', variety: 'JS-335', marketName: 'Latur APMC', district: 'Latur', base: 4780, unit: 'quintal' },
    { cropName: 'Soybean', variety: 'Yellow', marketName: 'Akola APMC', district: 'Akola', base: 4650, unit: 'quintal' },
    { cropName: 'Soybean', variety: 'JS-335', marketName: 'Pune Market Yard', district: 'Pune', base: 4910, unit: 'quintal' },
    { cropName: 'Wheat', variety: 'Lokwan', marketName: 'Pune Market Yard', district: 'Pune', base: 2880, unit: 'quintal' },
    { cropName: 'Wheat', variety: 'Sharbati', marketName: 'Akola APMC', district: 'Akola', base: 3040, unit: 'quintal' },
    { cropName: 'Cotton', variety: 'Long Staple', marketName: 'Akola APMC', district: 'Akola', base: 7350, unit: 'quintal' },
    { cropName: 'Cotton', variety: 'Bt Kapus', marketName: 'Latur APMC', district: 'Latur', base: 7220, unit: 'quintal' },
    { cropName: 'Grapes', variety: 'Thompson Seedless', marketName: 'Nashik APMC', district: 'Nashik', base: 6150, unit: 'quintal' },
    { cropName: 'Grapes', variety: 'Sonaka', marketName: 'Lasalgaon APMC', district: 'Nashik', base: 6420, unit: 'quintal' },
    { cropName: 'Sugarcane', variety: 'Co-86032', marketName: 'Kolhapur APMC', district: 'Kolhapur', base: 3320, unit: 'tonne' },
    { cropName: 'Sugarcane', variety: 'Co-86032', marketName: 'Pune Market Yard', district: 'Pune', base: 3180, unit: 'tonne' },
  ];

  const todayUtc = new Date();
  todayUtc.setUTCHours(0, 0, 0, 0);

  const mandiOps = [];
  for (let d = 34; d >= 0; d -= 1) {
    const priceDate = new Date(todayUtc);
    priceDate.setUTCDate(priceDate.getUTCDate() - d);

    for (let mIdx = 0; mIdx < MANDI_SERIES.length; mIdx += 1) {
      const m = MANDI_SERIES[mIdx];
      // Deterministic realistic gentle wave + slight upward trend
      const wave = Math.sin((34 - d + mIdx * 2) / 4.2) * (m.base * 0.045);
      const drift = (34 - d) * (m.base * 0.0014) * (mIdx % 3 === 0 ? 1.2 : 0.7);
      const modalPrice = Math.round((m.base + wave + drift) / 10) * 10;
      const spread = Math.round(m.base * 0.06);
      const minPrice = Math.max(100, modalPrice - spread);
      const maxPrice = modalPrice + spread;

      mandiOps.push({
        updateOne: {
          filter: {
            cropName: m.cropName,
            marketName: m.marketName,
            priceDate,
          },
          update: {
            $set: {
              variety: m.variety,
              district: m.district,
              state: 'Maharashtra',
              minPrice,
              maxPrice,
              modalPrice,
              unit: m.unit,
            },
          },
          upsert: true,
        },
      });
    }
  }
  await MandiPrice.bulkWrite(mandiOps, { ordered: false });
  console.log(`[seed] Upserted ${mandiOps.length} Maharashtra MandiPrice records (35 days)`);

  // 8. Seed sample FarmExpense & FarmRevenue records for demo farmer (idempotent via notes/buyerName marker)
  const sampleExpenses = [
    { season: 'Kharif 2026', cropName: 'Soybean', category: 'seeds', amount: 8600, date: '2026-07-05', notes: '[seed] JS-335 certified seed bags' },
    { season: 'Kharif 2026', cropName: 'Soybean', category: 'fertilizer', amount: 11200, date: '2026-07-24', notes: '[seed] DAP + Nano Urea foliar' },
    { season: 'Kharif 2026', cropName: 'Soybean', category: 'pesticide', amount: 5400, date: '2026-08-18', notes: '[seed] Neem oil & sticky traps' },
    { season: 'Kharif 2026', cropName: 'Soybean', category: 'labor', amount: 14500, date: '2026-09-29', notes: '[seed] Harvesting & threshing labor' },
    { season: 'Kharif 2026', cropName: 'Onion', category: 'seeds', amount: 6400, date: '2026-08-02', notes: '[seed] N-53 onion nursery seed' },
    { season: 'Kharif 2026', cropName: 'Onion', category: 'irrigation', amount: 7800, date: '2026-09-12', notes: '[seed] Drip fertigation & electricity' },
    { season: 'Kharif 2026', cropName: 'Onion', category: 'machinery', amount: 9500, date: '2026-10-15', notes: '[seed] Tractor bed preparation & transport' },
    { season: 'Rabi 2026', cropName: 'Wheat', category: 'seeds', amount: 6720, date: '2026-11-08', notes: '[seed] HD-2967 certified seed' },
    { season: 'Rabi 2026', cropName: 'Wheat', category: 'fertilizer', amount: 8900, date: '2026-11-28', notes: '[seed] Basal NPK + top dressing' },
    { season: 'Rabi 2026', cropName: 'Onion', category: 'transport', amount: 4200, date: '2026-12-04', notes: '[seed] Lasalgaon APMC tempo hire' },
  ];

  for (const exp of sampleExpenses) {
    await FarmExpense.findOneAndUpdate(
      { user: usersByRole.farmer._id, notes: exp.notes },
      { $set: { ...exp, user: usersByRole.farmer._id, date: new Date(exp.date) } },
      { upsert: true, new: true }
    );
  }

  const sampleRevenues = [
    { season: 'Kharif 2026', cropName: 'Soybean', quantity: 22, unit: 'quintal', pricePerUnit: 4820, totalAmount: 106040, buyerName: 'Latur Oil Mills', date: '2026-10-20', source: 'manual' },
    { season: 'Kharif 2026', cropName: 'Onion', quantity: 35, unit: 'quintal', pricePerUnit: 2380, totalAmount: 83300, buyerName: 'Lasalgaon Mandi Buyer', date: '2026-11-18', source: 'manual' },
    { season: 'Rabi 2026', cropName: 'Wheat', quantity: 18, unit: 'quintal', pricePerUnit: 2910, totalAmount: 52380, buyerName: 'Nashik Grain Traders', date: '2026-12-09', source: 'manual' },
  ];

  for (const rev of sampleRevenues) {
    await FarmRevenue.findOneAndUpdate(
      { user: usersByRole.farmer._id, buyerName: rev.buyerName, cropName: rev.cropName },
      { $set: { ...rev, user: usersByRole.farmer._id, date: new Date(rev.date) } },
      { upsert: true, new: true }
    );
  }
  console.log('[seed] Upserted demo farmer expenses (10) & revenues (3)');

  console.log('\n[seed] Sprint 4 seed complete!');
  console.log('  Farmer : farmer@farmez.demo / Farmer@1234');
  console.log('  Buyer  : buyer@farmez.demo  / Buyer@1234');
  console.log('  Admin  : admin@farmez.demo  (password from SEED_ADMIN_PASSWORD)');
};

seed()
  .catch((err) => {
    console.error('[seed] Failed:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
