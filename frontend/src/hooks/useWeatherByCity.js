import { useEffect, useState } from "react";

import { getLiveWeather } from "../services/weatherService";

export function useWeatherByCity(requests) {

  const cityKey = JSON.stringify(

    [...new Set(

      requests
        .map((request) =>
          request.city?.trim().toLowerCase()
        )
        .filter(Boolean)

    )].sort()

  );

  const [snapshot, setSnapshot] = useState({

    key: "[]",

    weatherByCity: {}

  });

  useEffect(() => {

    let active = true;

    const cities = JSON.parse(cityKey);

    async function loadWeather() {

      const results = await Promise.allSettled(

        cities.map(async (city) => {

          const weather = await getLiveWeather(city);

          return [city, weather];

        })

      );

      const weatherData = Object.fromEntries(

        results
          .filter((result) =>
            result.status === "fulfilled"
          )
          .map((result) => result.value)

      );

      if (active) {

        setSnapshot({

          key: cityKey,

          weatherByCity: weatherData

        });

      }

    }

    loadWeather();

    return () => {
      active = false;
    };

  }, [cityKey]);

  const weatherLoading = snapshot.key !== cityKey;

  return {

    weatherByCity: weatherLoading
      ? {}
      : snapshot.weatherByCity,

    weatherLoading

  };

}