import { useEffect, useState } from 'react';
import {
  Cloud,
  CloudRain,
  Droplets,
  Sun,
  Wind,
} from 'lucide-react';
import { weatherApi } from '../../services/weatherApi.js';
import { Badge, Card, CardContent, Skeleton } from '../ui/index.js';

const pickIcon = (condition = '') => {
  const c = condition.toLowerCase();
  if (c.includes('rain') || c.includes('drizzle') || c.includes('shower') || c.includes('storm')) {
    return CloudRain;
  }
  if (c.includes('cloud') || c.includes('overcast') || c.includes('fog') || c.includes('mist')) {
    return Cloud;
  }
  return Sun;
};

const shortDay = (isoDate) =>
  new Intl.DateTimeFormat('en-IN', { weekday: 'short' }).format(new Date(isoDate));

export function WeatherWidget({ district = 'Nashik' }) {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    weatherApi
      .getWeather(district)
      .then((res) => {
        if (active) setWeather(res.data);
      })
      .catch(() => {
        if (active) setWeather(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [district]);

  if (loading) {
    return (
      <Card>
        <CardContent className="p-5 space-y-3">
          <Skeleton className="h-5 w-36" />
          <Skeleton className="h-10 w-24" />
          <Skeleton className="h-14 w-full" />
        </CardContent>
      </Card>
    );
  }

  if (!weather) return null;

  const CurrentIcon = pickIcon(weather.current.condition);

  return (
    <Card className="overflow-hidden border-forest-200/80">
      <div className="bg-gradient-to-br from-forest-800 to-forest-950 p-5 text-white">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-forest-200">
              Farm Weather · {weather.district}
            </p>
            <div className="mt-1 flex items-end gap-2">
              <span className="text-3xl font-extrabold leading-none">
                {weather.current.tempC}°C
              </span>
              <span className="text-xs font-medium text-forest-100 pb-0.5">
                {weather.current.condition}
              </span>
            </div>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <CurrentIcon className="h-9 w-9 text-harvest-300" />
            <Badge
              variant={weather.source === 'live' ? 'success' : 'warning'}
              className="text-[10px] py-0 px-2"
            >
              {weather.source === 'live' ? 'Live' : 'Est.'}
            </Badge>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-xs text-forest-100/90 border-t border-forest-700/70 pt-3">
          <div className="flex items-center gap-1.5">
            <Droplets className="h-3.5 w-3.5 text-sky-300" />
            <span>{weather.current.humidity}% hum.</span>
          </div>
          <div className="flex items-center gap-1.5">
            <CloudRain className="h-3.5 w-3.5 text-sky-300" />
            <span>{weather.current.rainProbPct ?? 0}% rain</span>
          </div>
          <div className="flex items-center gap-1.5">
            <Wind className="h-3.5 w-3.5 text-forest-300" />
            <span>{weather.current.windKph} km/h</span>
          </div>
        </div>
      </div>

      <CardContent className="p-4 space-y-3">
        <div className="grid grid-cols-5 gap-1.5 text-center">
          {(weather.forecast || []).slice(0, 5).map((day) => {
            const DayIcon = pickIcon(day.condition);
            return (
              <div
                key={day.date}
                className="rounded-xl bg-stone-50 border border-stone-100 py-2 px-1"
              >
                <p className="text-[10px] font-bold text-stone-500 uppercase">
                  {shortDay(day.date)}
                </p>
                <DayIcon className="h-4 w-4 mx-auto my-1 text-forest-700" />
                <p className="text-xs font-bold text-stone-900">{day.tempMaxC}°</p>
                <p className="text-[10px] text-stone-400">{day.tempMinC}°</p>
              </div>
            );
          })}
        </div>

        <p className="rounded-xl bg-harvest-50 border border-harvest-200/70 px-3 py-2 text-[11px] font-medium text-harvest-900 leading-snug">
          {weather.farmingAdvisory}
        </p>
      </CardContent>
    </Card>
  );
}
