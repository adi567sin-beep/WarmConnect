import { useEffect, useState } from "react";

import {
  Truck,
  Package,
  MapPin,
  CheckCircle,
  ClipboardList,
  Clock
} from "lucide-react";

import { useVolunteers } from "../context/contexts";

import DeliveryVerification from "../components/DeliveryVerification";

function VolunteerDashboard() {

  const {

    tasks,

    acceptTask,

    cancelTask,

    collectTask,

    confirmDelivery

  } = useVolunteers();

  const [now, setNow] = useState(() => Date.now());

  // Update deadline monitoring every second

  useEffect(() => {

    const timer = setInterval(() => {

      setNow(Date.now());

    }, 1000);

    return () => clearInterval(timer);

  }, []);

  const statistics = [

    {
      title: "Available Tasks",

      value: tasks.filter(
        (task) =>
          task.status === "Available" &&
          now < new Date(task.pickupBy).getTime()
      ).length,

      icon: ClipboardList
    },

    {
      title: "Assigned Tasks",

      value: tasks.filter(
        (task) => task.status === "Assigned"
      ).length,

      icon: Package
    },

    {
      title: "Collected",

      value: tasks.filter(
        (task) => task.status === "Collected"
      ).length,

      icon: Truck
    },

    {
      title: "Confirmed Deliveries",

      value: tasks.filter(
        (task) =>
          task.status === "Delivered" &&
          task.verified
      ).length,

      icon: CheckCircle
    }

  ];

  const formatRemainingTime = (deadline) => {

    const remaining = new Date(deadline).getTime() - now;

    if (remaining <= 0) {

      return "Deadline passed";

    }

    const hours = Math.floor(
      remaining / 3600000
    );

    const minutes = Math.floor(
      (remaining % 3600000) / 60000
    );

    const seconds = Math.floor(
      (remaining % 60000) / 1000
    );

    return `${hours}h ${minutes}m ${seconds}s`;

  };

  return (

    <div className="min-h-screen bg-slate-100 p-6 md:p-10">

      <div className="max-w-7xl mx-auto">

        <h1 className="text-3xl font-bold">

          Volunteer Dashboard

        </h1>

        <p className="text-slate-500 mt-2 mb-8">

          Manage time-sensitive winter relief deliveries.

        </p>

        {/* Statistics */}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">

          {statistics.map((stat) => {

            const Icon = stat.icon;

            return (

              <div
                key={stat.title}
                className="bg-white border border-slate-200 rounded-xl p-6"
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

        {/* Task List */}

        <div className="bg-white rounded-xl border border-slate-200 p-6">

          <h2 className="text-xl font-bold mb-6">

            Collection and Delivery Tasks

          </h2>

          {tasks.length === 0 && (

            <p className="text-slate-500">

              No collection tasks available.

            </p>

          )}

          <div className="space-y-4">

            {tasks.map((task) => {

              const pickupExpired =
                now >= new Date(task.pickupBy).getTime();

              const deliveryExpired =
                now >= new Date(task.neededBy).getTime();

              return (

                <div
                  key={task.id}
                  className="border border-slate-200 rounded-xl p-6"
                >

                  <div className="flex justify-between gap-4">

                    <div>

                      <h3 className="text-xl font-bold">

                        {task.category}

                      </h3>

                      <p className="text-slate-500">

                        Quantity: {task.quantity}

                      </p>

                      {task.isDemo && (

                        <p className="text-xs text-blue-600 mt-1">

                          Demo Task

                        </p>

                      )}

                    </div>

                    <span className="bg-orange-100 text-orange-700 px-3 py-1 rounded-full text-sm self-start">

                      {task.status}

                    </span>

                  </div>

                  {/* Pickup and Delivery Locations */}

                  <div className="space-y-4 mt-6">

                    <div className="flex gap-3">

                      <MapPin className="text-blue-600" />

                      <div>

                        <p className="font-medium">

                          Pickup Location

                        </p>

                        <p className="text-slate-500">

                          {task.pickupLocation}

                        </p>

                      </div>

                    </div>

                    <div className="flex gap-3">

                      <MapPin className="text-green-600" />

                      <div>

                        <p className="font-medium">

                          Delivery Location

                        </p>

                        <p className="text-slate-500">

                          {task.deliveryLocation}

                        </p>

                        <p className="text-sm text-slate-500">

                          {task.organization}

                        </p>

                      </div>

                    </div>

                  </div>

                  {/* Deadline Monitoring */}

                  {task.status !== "Delivered" && (

                    <div className="bg-orange-50 rounded-lg p-4 mt-6">

                      <div className="flex gap-2 items-center">

                        <Clock
                          size={20}
                          className="text-orange-600"
                        />

                        <p className="font-bold">

                          Deadline Monitor

                        </p>

                      </div>

                      {task.status !== "Collected" && (

                        <p className="text-sm mt-3">

                          Pickup remaining:
                          {" "}{formatRemainingTime(task.pickupBy)}

                        </p>

                      )}

                      <p className="text-sm mt-2">

                        Delivery remaining:
                        {" "}{formatRemainingTime(task.neededBy)}

                      </p>

                      {pickupExpired &&
                        task.status !== "Collected" && (

                          <p className="text-red-600 font-semibold mt-2">

                            Pickup expired — replanning required.

                          </p>

                      )}

                      {deliveryExpired && (

                        <p className="text-red-600 font-semibold mt-2">

                          Delivery is overdue.

                        </p>

                      )}

                    </div>

                  )}

                  {/* Task Actions */}

                  <div className="mt-6">

                    {task.status === "Available" &&
                      !pickupExpired && (

                        <button

                          onClick={() => acceptTask(task.id)}

                          className="bg-orange-600 text-white px-5 py-3 rounded-lg"

                        >

                          Accept Task

                        </button>

                    )}

                    {task.status === "Assigned" && (

                      <div className="flex flex-wrap gap-3">

                        {!pickupExpired && (

                          <button

                            onClick={() => collectTask(task.id)}

                            className="bg-blue-600 text-white px-5 py-3 rounded-lg"

                          >

                            Mark as Collected

                          </button>

                        )}

                        <button

                          onClick={() => cancelTask(task.id)}

                          className="border border-red-500 text-red-600 px-5 py-3 rounded-lg"

                        >

                          Cancel Task

                        </button>

                      </div>

                    )}

                    {task.status === "Collected" && (

                      <DeliveryVerification

                        onVerify={(code) =>

                          confirmDelivery(task.id, code)

                        }

                      />

                    )}

                    {task.status === "Delivered" && (

                      <div className="bg-green-50 rounded-lg p-4">

                        <div className="flex gap-2 items-center text-green-600 font-semibold">

                          <CheckCircle />

                          Delivery Verified

                        </div>

                        <p className="text-sm mt-2">

                          {task.onTime
                            ? "Delivered on time"
                            : "Delivered after deadline"}

                        </p>

                      </div>

                    )}

                  </div>

                </div>

              );

            })}

          </div>

        </div>

      </div>

    </div>

  );

}

export default VolunteerDashboard;