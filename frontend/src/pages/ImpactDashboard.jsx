import { useEffect, useState } from "react";

import { getImpact } from "../services/impactService";

import {
  Gift,
  Package,
  Building2,
  CheckCircle,
  Truck,
  HeartHandshake
} from "lucide-react";

function ImpactDashboard() {

  const [impact, setImpact] = useState(null);

  const [loading, setLoading] = useState(true);

  const [error, setError] = useState("");

  useEffect(() => {

    let active = true;

    async function loadImpact() {

      try {

        const result = await getImpact();

        if (active) {
          setImpact(result);
        }

      } catch (err) {

        if (active) {
          setError(
            err.message || "Unable to load impact statistics"
          );
        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }

    }

    loadImpact();

    return () => {
      active = false;
    };

  }, []);

  if (loading) {

    return (

      <div className="min-h-screen bg-slate-100 p-10 text-center">

        Loading community impact...

      </div>

    );

  }

  if (error || !impact) {

    return (

      <div className="min-h-screen bg-slate-100 p-10 text-center text-red-600">

        {error || "Impact statistics unavailable"}

      </div>

    );

  }

  const {

    donationListings,

    totalItems,

    requestCount,

    fulfilledRequests,

    totalRequested,

    fulfilledQuantity,

    deliveredItems,

    verifiedDeliveryCount,

    onTimeDeliveries,

    onTimeRate,

    fulfillmentRate,

    highPriorityRequired,

    highPriorityFulfilled,

    highPriorityRate,

    weatherCoverage,

    categoryStats,

    recoveredTaskCount,

    recoveredItems,

    verifiedHighPriorityItems

  } = impact;

  const statistics = [

    {
      title: "Donation Listings",
      value: donationListings,
      icon: Gift,
      color: "text-orange-600"
    },

    {
      title: "Items Offered",
      value: totalItems,
      icon: Package,
      color: "text-blue-600"
    },

    {
      title: "NGO Requests",
      value: requestCount,
      icon: Building2,
      color: "text-purple-600"
    },

    {
      title: "Fulfilled Requests",
      value: fulfilledRequests,
      icon: CheckCircle,
      color: "text-green-600"
    },

    {
      title: "Items Delivered",
      value: deliveredItems,
      icon: Truck,
      color: "text-green-600"
    },

    {
      title: "Fulfillment Rate",
      value: `${fulfillmentRate}%`,
      icon: HeartHandshake,
      color: "text-orange-600"
    },

    {
      title: "Verified Deliveries",
      value: verifiedDeliveryCount,
      icon: CheckCircle,
      color: "text-green-600"
    },

    {
      title: "On-Time Delivery Rate",
      value: onTimeRate === null
        ? "N/A"
        : `${onTimeRate}%`,
      icon: Truck,
      color: "text-blue-600"
    },

    {
      title: "High-Priority Fulfillment",
      value: highPriorityRate === null
        ? "N/A"
        : `${highPriorityRate}%`,
      icon: HeartHandshake,
      color: "text-purple-600"
    }

  ];

  return (

    <div className="min-h-screen bg-slate-100 p-6 md:p-10">

      <div className="max-w-7xl mx-auto">

        {/* Header */}

        <div className="mb-8">

          <h1 className="text-3xl font-bold text-slate-900">

            Community Impact

          </h1>

          <p className="text-slate-500 mt-2">

            Track community contributions, verified
            deliveries and winter relief performance.

          </p>

        </div>

        {/* Statistics Cards */}

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-5 mb-8">

          {statistics.map((stat) => {

            const Icon = stat.icon;

            return (

              <div
                key={stat.title}
                className="bg-white border border-slate-200 rounded-xl p-6"
              >

                <Icon
                  size={30}
                  className={stat.color}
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

        {/* Analytics Section */}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

          {/* Donation Distribution */}

          <div className="bg-white border border-slate-200 rounded-xl p-6">

            <h2 className="text-xl font-bold mb-6">
              Donation Distribution
            </h2>

            {Object.keys(categoryStats).length === 0 ? (

              <p className="text-slate-500">
                No donations recorded yet.
              </p>

            ) : (

              Object.entries(categoryStats).map(

                ([category, quantity]) => (

                  <div key={category} className="mb-6">

                    <div className="flex justify-between mb-2">

                      <span className="font-medium">
                        {category}
                      </span>

                      <span>
                        {quantity} items
                      </span>

                    </div>

                    <div className="bg-slate-200 h-4 rounded-full overflow-hidden">

                      <div
                        className="bg-orange-500 h-full rounded-full"
                        style={{
                          width: `${totalItems > 0
                            ? (quantity / totalItems) * 100
                            : 0}%`
                        }}
                      />

                    </div>

                  </div>

                )

              )

            )}

          </div>

          {/* Request Fulfillment */}

          <div className="bg-white border border-slate-200 rounded-xl p-6">

            <h2 className="text-xl font-bold mb-6">
              Request Fulfillment
            </h2>

            <div className="text-center py-6">

              <h3 className="text-6xl font-bold text-green-600">
                {fulfillmentRate}%
              </h3>

              <p className="text-slate-500 mt-3">

                {fulfilledQuantity} of
                {" "}{totalRequested} items fulfilled

              </p>

            </div>

            <div className="bg-slate-200 h-5 rounded-full overflow-hidden">

              <div
                className="bg-green-600 h-full rounded-full"
                style={{
                  width: `${fulfillmentRate}%`
                }}
              />

            </div>

            <div className="mt-6 flex justify-between">

              <span>Total Required</span>

              <strong>{totalRequested}</strong>

            </div>

            <div className="mt-3 flex justify-between">

              <span>Remaining Items</span>

              <strong>

                {Math.max(
                  0,
                  totalRequested - fulfilledQuantity
                )}

              </strong>

            </div>

          </div>

          {/* High-Priority Fulfillment */}

          <div className="bg-white border border-slate-200 rounded-xl p-6">

            <h2 className="text-xl font-bold mb-6">

              High-Priority Relief Performance

            </h2>

            <div className="text-center py-4">

              <h3 className="text-5xl font-bold text-purple-600">

                {highPriorityRate === null
                  ? "N/A"
                  : `${highPriorityRate}%`}

              </h3>

              <p className="text-slate-500 mt-3">

                {highPriorityFulfilled} of
                {" "}{highPriorityRequired}
                {" "}high-priority items fulfilled

              </p>

            </div>

            <div className="bg-slate-200 h-4 rounded-full overflow-hidden">

              <div
                className="bg-purple-600 h-full rounded-full"
                style={{
                  width: `${highPriorityRate ?? 0}%`
                }}
              />

            </div>

            <p className="text-xs text-slate-500 mt-4">

              Priority classification uses current live
              overnight weather forecasts from Open-Meteo.

              {" "}Weather coverage:
              {" "}{weatherCoverage} of
              {" "}{requestCount} requests.

            </p>

          </div>

          {/* Delivery Performance */}

          <div className="bg-white border border-slate-200 rounded-xl p-6">

            <h2 className="text-xl font-bold mb-6">
              Delivery Performance
            </h2>

            <div className="text-center py-4">

              <h3 className="text-5xl font-bold text-blue-600">

                {onTimeRate === null
                  ? "N/A"
                  : `${onTimeRate}%`}

              </h3>

              <p className="text-slate-500 mt-3">

                On-Time Delivery Rate

              </p>

            </div>

            <div className="mt-6 flex justify-between">

              <span>Verified Deliveries</span>

              <strong>{verifiedDeliveryCount}</strong>

            </div>

            <div className="mt-3 flex justify-between">

              <span>On-Time Deliveries</span>

              <strong>{onTimeDeliveries}</strong>

            </div>

          </div>

        </div>

        {/* Self-Healing Recovery Performance */}

        <div className="mt-6 bg-white border border-slate-200 rounded-xl p-6">

          <h2 className="text-xl font-bold mb-6">

            Self-Healing Relief Performance

          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

            <div className="bg-orange-50 rounded-xl p-5">

              <p className="text-sm text-slate-500">

                Expired Tasks Recovered

              </p>

              <h3 className="text-3xl font-bold text-orange-600 mt-2">

                {recoveredTaskCount}

              </h3>

            </div>

            <div className="bg-green-50 rounded-xl p-5">

              <p className="text-sm text-slate-500">

                Reserved Items Released

              </p>

              <h3 className="text-3xl font-bold text-green-600 mt-2">

                {recoveredItems}

              </h3>

            </div>

            <div className="bg-purple-50 rounded-xl p-5">

              <p className="text-sm text-slate-500">

                Verified High-Priority Items Delivered

              </p>

              <h3 className="text-3xl font-bold text-purple-600 mt-2">

                {verifiedHighPriorityItems}

              </h3>

            </div>

          </div>

          <p className="text-sm text-slate-500 mt-5">

            Recovery automatically releases inventory from
            expired, uncollected tasks and searches for
            feasible replacement allocations.

          </p>

        </div>

      </div>

    </div>

  );

}

export default ImpactDashboard;