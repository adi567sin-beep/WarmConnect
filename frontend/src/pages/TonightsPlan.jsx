import { useState } from "react";

import {
  MoonStar,
  Package,
  Building2,
  AlertTriangle,
  RefreshCw,
  Truck
} from "lucide-react";

import { useRequests } from "../context/contexts";

import {
  generateMatchingPlan,
  reserveMatchingPlan
} from "../services/matchingService";

import WeatherCard from "../components/WeatherCard";
import PriorityBadge from "../components/PriorityBadge";
import DeadlineIndicator from "../components/DeadlineIndicator";

function TonightsPlan() {

  const { requests } = useRequests();

  const [plans, setPlans] = useState([]);

  const [generated, setGenerated] = useState(false);

  const [generating, setGenerating] = useState(false);

  const [error, setError] = useState(null);

  const [reserving, setReserving] = useState(false);

  const [reservation, setReservation] = useState(null);

  const handleGeneratePlan = async () => {

    if (generating || reserving) return;

    try {

      setGenerating(true);

      setError(null);

      setReservation(null);

      const result = await generateMatchingPlan();

      setPlans(result.plans);

      setGenerated(true);

    } catch (err) {

      setError(err.message);

      setPlans([]);

      setGenerated(false);

    } finally {

      setGenerating(false);

    }

  };

  const handleReservePlan = async () => {

    if (reserving || generating) return;

    const confirmed = window.confirm(

      "Confirm this relief plan? The backend will recheck " +
      "available inventory and create delivery tasks."

    );

    if (!confirmed) return;

    try {

      setReserving(true);

      setError(null);

      const result = await reserveMatchingPlan();

      setReservation(result);

      setPlans(result.plans);

      setGenerated(true);

    } catch (err) {

      setError(err.message);

    } finally {

      setReserving(false);

    }

  };

  const totalDemand = plans.reduce(

    (sum, plan) => sum + plan.requiredQuantity,

    0

  );

  const totalAllocated = plans.reduce(

    (sum, plan) => sum + plan.allocatedQuantity,

    0

  );

  const totalShortage = plans.reduce(

    (sum, plan) => sum + plan.shortage,

    0

  );

  const statistics = [

    {
      title: "Active Requests",
      value: plans.length,
      icon: Building2
    },

    {
      title: "Unallocated Demand",
      value: totalDemand,
      icon: Package
    },

    {
      title: reservation
        ? "Reserved Allocation"
        : "Proposed Allocation",
      value: totalAllocated,
      icon: Truck
    },

    {
      title: "Uncovered Shortage",
      value: totalShortage,
      icon: AlertTriangle
    }

  ];

  return (

    <div className="min-h-screen bg-slate-100 p-6 md:p-10">

      <div className="max-w-7xl mx-auto">

        {/* Header */}

        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">

          <div>

            <div className="flex items-center gap-3">

              <MoonStar
                size={32}
                className="text-orange-600"
              />

              <h1 className="text-3xl font-bold">
                Tonight's Relief Plan
              </h1>

            </div>

            <p className="text-slate-500 mt-3">
              Weather-aware winter relief coordination.
            </p>

          </div>

          <button
            onClick={handleGeneratePlan}
            disabled={generating || reserving}
            className="bg-orange-600 hover:bg-orange-700 text-white px-5 py-3 rounded-lg flex items-center gap-2 disabled:opacity-50"
          >

            <RefreshCw
              size={20}
              className={generating ? "animate-spin" : ""}
            />

            {generating
              ? "Generating Plan..."
              : "Generate Relief Plan"}

          </button>

          {generated &&
            totalAllocated > 0 &&
            !reservation && (

              <button
                onClick={handleReservePlan}
                disabled={reserving || generating}
                className="bg-green-600 hover:bg-green-700 text-white px-5 py-3 rounded-lg flex items-center gap-2 disabled:opacity-50"
              >

                <Truck size={20} />

                {reserving

                  ? "Reserving Inventory..."

                  : "Confirm & Reserve Inventory"}

              </button>

            )}



        </div>

        {/* Demo Notice */}

        {reservation ? (

          <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 text-green-700">

            {reservation.tasksCreated > 0

              ? `Inventory reserved successfully.
         ${reservation.tasksCreated} volunteer task(s) created.`

              : "No additional inventory could be reserved."}

          </div>

        ) : (

          <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6 text-blue-700">

            Preview mode: Allocations are calculated using live
            weather forecasts and current DynamoDB inventory.
            Inventory will not be reserved until the plan is confirmed.

          </div>

        )}

        {error && (

          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 text-red-700">
            {error}
          </div>

        )}

        {!generated ? (

          <div className="bg-white rounded-xl p-12 text-center border border-slate-200">

            <MoonStar
              size={48}
              className="mx-auto text-orange-600 mb-4"
            />

            <h2 className="text-xl font-bold">
              Ready to Coordinate Winter Relief
            </h2>

            <p className="text-slate-500 mt-3">

             {requests.length} relief requests recorded
for your organization.

            </p>

            <p className="text-slate-500 mt-2">

              Click Generate Relief Plan to identify
              suitable donation matches.

            </p>

          </div>

        ) : (

          <>

            {/* Statistics */}

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">

              {statistics.map((stat) => {

                const Icon = stat.icon;

                return (

                  <div
                    key={stat.title}
                    className="bg-white rounded-xl border border-slate-200 p-6"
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

            {/* Matching Results */}

            <h2 className="text-2xl font-bold mb-5">

              Prioritized Shelter Queue

            </h2>

            {plans.length === 0 && (

              <div className="bg-white p-8 rounded-xl text-slate-500">

                No unfulfilled NGO requests found.

              </div>

            )}

            <div className="space-y-6">

              {plans.map((plan, index) => (

                <div
                  key={plan.requestId}
                  className="bg-white border border-slate-200 rounded-xl p-6"
                >

                  <div className="flex flex-wrap justify-between gap-4 mb-6">

                    <div>

                      <p className="text-orange-600 font-medium">

                        Priority #{index + 1}

                      </p>

                      <h3 className="text-2xl font-bold mt-1">

                        {plan.organization}

                      </h3>

                      <p className="text-slate-500">

                        {plan.city} — {plan.category}

                      </p>

                    </div>

                    <PriorityBadge
                      score={plan.priorityScore}
                    />

                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">

                    <WeatherCard
                      weather={plan.weather}
                    />

                    <div className="bg-slate-100 rounded-xl p-5">

                      <p>Required: {plan.requiredQuantity}</p>

                      <p className="text-green-600 mt-2">

                        {reservation
                          ? "Reserved Allocation:"
                          : "Proposed Allocation:"}
                        {" "}{plan.allocatedQuantity}

                      </p>

                      <p className="text-red-600 font-semibold mt-2">

                        Shortage: {plan.shortage}

                      </p>

                    </div>

                  </div>

                  <DeadlineIndicator
                    deadline={plan.neededBy}
                  />

                  <h4 className="font-bold mt-6 mb-4">

                    {reservation
                      ? "Reserved Donor Matches"
                      : "Proposed Donor Matches"}

                  </h4>

                  {plan.allocations.length === 0 ? (

                    <p className="text-slate-500">

                      {plan.deadlineValid
                        ? "No compatible donations available."
                        : "Delivery deadline is invalid or has passed."}

                    </p>

                  ) : (

                    <div className="space-y-3">

                      {plan.allocations.map((allocation) => (

                        <div
                          key={allocation.donationId}
                          className="border border-slate-200 rounded-lg p-4 flex justify-between items-center gap-4"
                        >

                          <div>

                            <p className="font-semibold">

                              {allocation.category}

                            </p>

                            <p className="text-sm text-slate-500 mt-1">

                              {allocation.pickupLocation}
                              {" → "}
                              {allocation.deliveryLocation}

                            </p>

                          </div>

                          <span className="bg-green-100 text-green-700 px-3 py-2 text-sm rounded-lg">

                            {allocation.quantity} items

                          </span>

                        </div>

                      ))}

                    </div>

                  )}

                  <p className={`mt-5 font-semibold ${plan.shortage === 0
                    ? "text-green-600"
                    : "text-orange-600"
                    }`}>

                    {plan.shortage === 0
                      ? (reservation
                        ? "Inventory reserved; awaiting delivery"
                        : "Fully allocated in proposed plan")
                      : `${plan.shortage} additional items required`}

                  </p>

                </div>

              ))}

            </div>

          </>

        )}

      </div>

    </div>

  );
}

export default TonightsPlan;