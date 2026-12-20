import { MoonStar, Thermometer } from "lucide-react";

function WeatherCard({ weather }) {

  return (
    <div className="bg-slate-900 text-white rounded-xl p-5">

      <div className="flex justify-between items-center">

        <div>

          <p className="text-slate-300 text-sm">
            Tonight's Minimum
          </p>

          <h3 className="text-3xl font-bold mt-2">
            {weather.minTemperature}°C
          </h3>

        </div>

        <MoonStar
          size={36}
          className="text-blue-300"
        />

      </div>

      <div className="flex items-center gap-2 mt-4">

        <Thermometer
          size={18}
          className="text-blue-300"
        />

        <span>{weather.city}</span>

      </div>

      {weather.isDemo && (

        <p className="text-xs text-slate-400 mt-3">
          Simulated forecast — demo data
        </p>

      )}

    </div>
  );
}

export default WeatherCard;