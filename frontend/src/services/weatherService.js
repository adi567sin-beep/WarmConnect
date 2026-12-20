import { apiRequest } from "./api";

export async function getLiveWeather(city) {

  if (!city?.trim()) {

    throw new Error("City is required");

  }

  const data = await apiRequest(
    `/weather?city=${encodeURIComponent(city.trim())}`
  );

  return {

    city: data.weather.displayCity,

    minTemperature: data.weather.temperature,

    isDemo: false,

    source: data.weather.source,

    forecastDate: data.weather.forecastDate,

    forecastStart: data.weather.forecastStart,

    forecastEnd: data.weather.forecastEnd,

    fetchedAt: data.weather.fetchedAt,

    cached: data.cached

  };

}

// Temporary compatibility for existing pages

const demoTemperatures = {

  bengaluru: 12,
  delhi: 6,
  jaipur: 10,
  shimla: 2,
  mumbai: 18

};

export function getDemoWeather(city) {

  const normalizedCity = city?.trim().toLowerCase();

  return {

    city: city || "Unknown",

    minTemperature:
      demoTemperatures[normalizedCity] ?? 12,

    isDemo: true

  };

}