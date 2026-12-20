import { Link } from "react-router-dom";

import {
  ClipboardList,
  AlertCircle,
  CheckCircle,
  Package,
  Plus,
  MoonStar
} from "lucide-react";

import { useRequests } from "../context/contexts";

import PriorityBadge from "../components/PriorityBadge";
import DeadlineIndicator from "../components/DeadlineIndicator";

import { useWeatherByCity } from "../hooks/useWeatherByCity";

import { calculatePriority } from "../utils/priorityScore";

import NGODeliveryCodes from "../components/NGODeliveryCodes";

function NGODashboard() {

  const {
    requests,
    loading,
    error
  } = useRequests();

  const validRequests = (requests || []).filter(Boolean);

  const {
    weatherByCity,
    weatherLoading
  } = useWeatherByCity(validRequests);

  // Calculate priority using live weather

  
  const prioritizedRequests = validRequests
    .map((request) => {

      const city = request.city?.trim().toLowerCase();

      const weather = weatherByCity[city];

      const priorityScore =
        Number.isFinite(weather?.minTemperature)
          ? calculatePriority(
              request,
              weather.minTemperature
            )
          : null;

      return {

        ...request,

        weather,

        priorityScore

      };

    })
    .sort(
      (a, b) =>
        (b.priorityScore ?? -1) -
        (a.priorityScore ?? -1)
    );

  // Dashboard statistics

  const urgentRequests = validRequests.filter(
    (request) =>
      request.urgency === "High" &&
      request.status !== "Fulfilled"
  ).length;

  const fulfilledRequests = validRequests.filter(
    (request) =>
      request.status === "Fulfilled"
  ).length;

  const totalRequired = validRequests.reduce(
    (sum, request) =>
      sum + Number(request.quantity),
    0
  );

  const statistics = [
    {
      title: "Total Requests",
      value: validRequests.length,
      icon: ClipboardList
    },
    {
      title: "Urgent Requests",
      value: urgentRequests,
      icon: AlertCircle
    },
    {
      title: "Fulfilled Requests",
      value: fulfilledRequests,
      icon: CheckCircle
    },
    {
      title: "Items Requested",
      value: totalRequired,
      icon: Package
    }
  ];

  if (loading) {

    return (
      <div className="min-h-screen bg-slate-100 flex flex-col items-center justify-center gap-4">

        <div className="w-10 h-10 border-4 border-orange-200 border-t-orange-600 rounded-full animate-spin" />

        <p>Loading NGO requests...</p>

      </div>
    );

  }

  if (error) {

    return (
      <div className="p-10 text-center text-red-600">
        Unable to load requests: {error}
      </div>
    );

  }

  return (

    <div className="min-h-screen bg-slate-100 p-6 md:p-10">

      <div className="max-w-7xl mx-auto">

        {/* Header */}

        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">

          <div>

            <h1 className="text-3xl font-bold text-slate-900">
              NGO Dashboard
            </h1>

            <p className="text-slate-500 mt-2">
              Weather-aware winter relief request management.
            </p>

          </div>

          <Link
            to="/request"
            className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-5 py-3 rounded-lg"
          >
            <Plus size={20} />
            Create Request
          </Link>

        </div>

        {/* Statistics */}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">

          {statistics.map((stat) => {

            const Icon = stat.icon;

            return (

              <div
                key={stat.title}
                className="bg-white border border-slate-200 p-6 rounded-xl"
              >

                <Icon
                  size={28}
                  className="text-orange-600"
                />

                <p className="text-slate-500 mt-4">
                  {stat.title}
                </p>

                <h2 className="text-3xl font-bold mt-2">
                  {stat.value}
                </h2>

              </div>

            );

          })}

        </div>

        <NGODeliveryCodes />

        {/* Prioritized Requests */}

        <div className="bg-white rounded-xl border border-slate-200 p-6">

          <h2 className="text-xl font-bold">
            Prioritized Winter Relief Requests
          </h2>

          <p className="text-slate-500 text-sm mt-2 mb-6">

            Requests are ranked using live weather,
            shortages and reported urgency.

          </p>

          {prioritizedRequests.length === 0 ? (

            <div className="text-center py-12 text-slate-500">

              <ClipboardList
                size={48}
                className="mx-auto mb-4"
              />

              <p>No requests created yet.</p>

              <Link
                to="/request"
                className="inline-block mt-4 text-orange-600 font-semibold"
              >
                Create your first request
              </Link>

            </div>

          ) : (

            <div className="space-y-6">

              {prioritizedRequests.map((request) => {

                const fulfilled =
                  Number(request.fulfilledQuantity || 0);

                const quantity =
                  Number(request.quantity);

                const remaining = Math.max(
                  0,
                  quantity - fulfilled
                );

                const progress = quantity > 0
                  ? Math.min(
                      100,
                      Math.round(
                        (fulfilled / quantity) * 100
                      )
                    )
                  : 0;

                return (

                  <div
                    key={request.id}
                    className="border border-slate-200 rounded-xl p-6"
                  >

                    <div className="flex flex-wrap justify-between gap-4 mb-6">

                      <div>

                        <h3 className="text-xl font-bold">
                          {request.category}
                        </h3>

                        <p className="text-slate-500 text-sm mt-1">
                          {request.organization}
                        </p>

                        <p className="text-slate-500 text-sm">
                          {request.location}
                        </p>

                      </div>

                      {request.priorityScore !== null ? (

                        <PriorityBadge
                          score={request.priorityScore}
                        />

                      ) : (

                        <span className="bg-slate-100 rounded-lg px-4 py-2 text-sm">

                          {weatherLoading
                            ? "Calculating priority..."
                            : "Priority unavailable"}

                        </span>

                      )}

                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

                      {/* Live Weather Card */}

                      <div className="bg-slate-900 rounded-xl p-5 text-white">

                        <div className="flex justify-between">

                          <div>

                            <p className="text-slate-300 text-sm">
                              Tonight's Minimum
                            </p>

                            <h3 className="text-3xl font-bold mt-3">

                              {request.weather
                                ? `${request.weather.minTemperature}°C`
                                : weatherLoading
                                  ? "Loading..."
                                  : "Unavailable"}

                            </h3>

                          </div>

                          <MoonStar
                            size={32}
                            className="text-blue-300"
                          />

                        </div>

                        <p className="mt-3">
                          {request.city}
                        </p>

                        {request.weather && (

                          <a
                            href="https://open-meteo.com/"
                            target="_blank"
                            rel="noreferrer"
                            className="block text-xs text-slate-300 mt-3"
                          >

                            Live forecast — Open-Meteo

                          </a>

                        )}

                      </div>

                      {/* Shortage */}

                      <div className="bg-slate-100 rounded-xl p-5">

                        <p className="text-slate-500">
                          Remaining Shortage
                        </p>

                        <h3 className="text-3xl font-bold text-orange-600 mt-2">
                          {remaining}
                        </h3>

                        <p className="text-sm mt-2">
                          Of {quantity} items required
                        </p>

                        <p className="text-sm mt-2">
                          Reported Urgency: {request.urgency}
                        </p>

                      </div>

                    </div>

                    <DeadlineIndicator
                      deadline={request.neededBy}
                    />

                    {/* Priority Explanation */}

                    <div className="bg-blue-50 rounded-lg p-4 mt-4">

                      <h4 className="font-semibold text-blue-700">
                        Why this priority?
                      </h4>

                      <ul className="list-disc list-inside text-sm text-slate-600 mt-2 space-y-1">

                        <li>

                          {request.weather
                            ? `Minimum forecast temperature: ${request.weather.minTemperature}°C`
                            : "Weather forecast unavailable"}

                        </li>

                        <li>
                          Unfulfilled quantity: {remaining} items
                        </li>

                        <li>
                          NGO-reported urgency: {request.urgency}
                        </li>

                      </ul>

                    </div>

                    {/* Fulfillment */}

                    <div className="flex justify-between text-sm mt-6">

                      <span>
                        Fulfilled: {fulfilled}/{quantity}
                      </span>

                      <span>{progress}%</span>

                    </div>

                    <div className="bg-slate-200 rounded-full h-3 mt-2 overflow-hidden">

                      <div
                        className="bg-green-600 h-full rounded-full"
                        style={{
                          width: `${progress}%`
                        }}
                      />

                    </div>

                    <p className="text-sm text-slate-500 mt-4">
                      Status: {request.status}
                    </p>

                  </div>

                );

              })}

            </div>

          )}

        </div>

      </div>

    </div>

  );

}

export default NGODashboard;