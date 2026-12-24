const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutes
const cache = new Map();

const DISTRICT_COORDS = {
  nashik: { name: 'Nashik', lat: 19.9975, lon: 73.7898, baseTemp: 28, humidity: 52, rainProb: 15 },
  lasalgaon: { name: 'Lasalgaon', lat: 20.1469, lon: 74.2367, baseTemp: 29, humidity: 48, rainProb: 12 },
  pune: { name: 'Pune', lat: 18.5204, lon: 73.8567, baseTemp: 27, humidity: 55, rainProb: 20 },
  akola: { name: 'Akola', lat: 20.7002, lon: 77.0082, baseTemp: 32, humidity: 40, rainProb: 10 },
  latur: { name: 'Latur', lat: 18.4088, lon: 76.5604, baseTemp: 31, humidity: 42, rainProb: 18 },
  kolhapur: { name: 'Kolhapur', lat: 16.705, lon: 74.2433, baseTemp: 26, humidity: 68, rainProb: 35 },
  nagpur: { name: 'Nagpur', lat: 21.1458, lon: 79.0882, baseTemp: 31, humidity: 44, rainProb: 14 },
  jalgaon: { name: 'Jalgaon', lat: 21.0077, lon: 75.5626, baseTemp: 33, humidity: 38, rainProb: 8 },
  sangli: { name: 'Sangli', lat: 16.8524, lon: 74.5815, baseTemp: 28, humidity: 58, rainProb: 22 },
  satara: { name: 'Satara', lat: 17.6805, lon: 74.0183, baseTemp: 26, humidity: 60, rainProb: 25 },
  aurangabad: { name: 'Chhatrapati Sambhajinagar', lat: 19.8762, lon: 75.3433, baseTemp: 30, humidity: 45, rainProb: 15 },
};

const WMO_CODE_LABELS = {
  0: 'Clear Sky',
  1: 'Mainly Clear',
  2: 'Partly Cloudy',
  3: 'Overcast',
  45: 'Foggy',
  48: 'Mist',
  51: 'Light Drizzle',
  53: 'Drizzle',
  55: 'Heavy Drizzle',
  61: 'Light Rain',
  63: 'Moderate Rain',
  65: 'Heavy Rain',
  80: 'Rain Showers',
  81: 'Heavy Showers',
  95: 'Thunderstorm',
};

const buildAdvisory = ({ tempC, humidity, rainfallMm, rainProb }) => {
  if (rainfallMm >= 5 || rainProb >= 60) {
    return 'Hold foliar sprays and ensure field drainage ahead of expected rain.';
  }
  if (humidity >= 75) {
    return 'High humidity detected — monitor onion and grape canopies for fungal blight.';
  }
  if (tempC >= 35) {
    return 'Hot dry spell — schedule drip irrigation during early morning or evening.';
  }
  return 'Favorable clear window for spraying, weeding, and sun-drying harvested lots.';
};

const buildFallbackWeather = (districtInput) => {
  const key = String(districtInput || 'nashik').trim().toLowerCase();
  const profile = DISTRICT_COORDS[key] || {
    name: districtInput?.trim() || 'Nashik',
    ...DISTRICT_COORDS.nashik,
  };

  const today = new Date();
  const forecast = Array.from({ length: 5 }).map((_, idx) => {
    const d = new Date(today);
    d.setDate(d.getDate() + idx);
    const wave = [0, 1, -1, 0, 2][idx];
    const rainProb = Math.min(85, Math.max(5, profile.rainProb + [0, 5, 12, 4, -3][idx]));
    return {
      date: d.toISOString().slice(0, 10),
      tempMaxC: profile.baseTemp + 3 + wave,
      tempMinC: profile.baseTemp - 8 + wave,
      rainProbPct: rainProb,
      rainfallMm: rainProb >= 35 ? 2.4 : 0,
      condition: rainProb >= 40 ? 'Scattered Clouds' : rainProb >= 25 ? 'Partly Cloudy' : 'Clear Sky',
    };
  });

  const current = {
    tempC: profile.baseTemp,
    humidity: profile.humidity,
    windKph: 11,
    condition: profile.rainProb >= 30 ? 'Partly Cloudy' : 'Mainly Clear',
    rainfallMm: 0,
    rainProbPct: forecast[0].rainProbPct,
  };

  return {
    district: profile.name,
    current,
    forecast,
    farmingAdvisory: buildAdvisory({
      tempC: current.tempC,
      humidity: current.humidity,
      rainfallMm: current.rainfallMm,
      rainProb: current.rainProbPct,
    }),
    source: 'fallback',
    updatedAt: new Date().toISOString(),
  };
};

export const getWeatherByDistrict = async (districtInput = 'Nashik') => {
  const key = String(districtInput || 'nashik').trim().toLowerCase();
  const cached = cache.get(key);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.data, cached: true };
  }

  const coords = DISTRICT_COORDS[key] || DISTRICT_COORDS.nashik;
  const displayName = DISTRICT_COORDS[key]?.name || districtInput.trim() || 'Nashik';

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);

  try {
    const url =
      `https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}` +
      `&current=temperature_2m,relative_humidity_2m,precipitation,weather_code,wind_speed_10m` +
      `&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max` +
      `&timezone=Asia%2FKolkata&forecast_days=5`;

    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);
    const json = await res.json();

    const cur = json?.current;
    const daily = json?.daily;
    if (!cur || !daily?.time?.length) {
      throw new Error('Incomplete Open-Meteo payload');
    }

    const forecast = daily.time.map((date, i) => ({
      date,
      tempMaxC: Math.round(daily.temperature_2m_max?.[i] ?? 0),
      tempMinC: Math.round(daily.temperature_2m_min?.[i] ?? 0),
      rainProbPct: Math.round(daily.precipitation_probability_max?.[i] ?? 0),
      rainfallMm: Math.round((daily.precipitation_sum?.[i] ?? 0) * 10) / 10,
      condition: WMO_CODE_LABELS[daily.weather_code?.[i]] || 'Clear Sky',
    }));

    const current = {
      tempC: Math.round(cur.temperature_2m ?? 0),
      humidity: Math.round(cur.relative_humidity_2m ?? 0),
      windKph: Math.round(cur.wind_speed_10m ?? 0),
      condition: WMO_CODE_LABELS[cur.weather_code] || 'Clear Sky',
      rainfallMm: Math.round((cur.precipitation ?? 0) * 10) / 10,
      rainProbPct: forecast[0]?.rainProbPct ?? 0,
    };

    const payload = {
      district: displayName,
      current,
      forecast,
      farmingAdvisory: buildAdvisory({
        tempC: current.tempC,
        humidity: current.humidity,
        rainfallMm: current.rainfallMm,
        rainProb: current.rainProbPct,
      }),
      source: 'live',
      updatedAt: new Date().toISOString(),
    };

    cache.set(key, { data: payload, expiresAt: Date.now() + CACHE_TTL_MS });
    return payload;
  } catch {
    const fallback = buildFallbackWeather(displayName);
    cache.set(key, { data: fallback, expiresAt: Date.now() + 5 * 60 * 1000 });
    return fallback;
  } finally {
    clearTimeout(timer);
  }
};
