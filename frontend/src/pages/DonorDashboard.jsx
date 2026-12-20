import { Link } from "react-router-dom";

import {
  Gift,
  Package,
  Clock,
  CheckCircle,
  Plus
} from "lucide-react";

import { useDonations } from "../context/contexts";

function DonorDashboard() {

  const { donations } = useDonations();

  const getAvailable = (donation) => {

    return Math.max(

      0,

      Number(donation.quantity) -
      Number(donation.reservedQuantity || 0) -
      Number(donation.deliveredQuantity || 0)

    );

  };

  const totalItems = donations.reduce(
    (sum, donation) =>
      sum + Number(donation.quantity),
    0
  );

  const availableItems = donations.reduce(
    (sum, donation) =>
      sum + getAvailable(donation),
    0
  );

  const reservedItems = donations.reduce(
    (sum, donation) =>
      sum + Number(donation.reservedQuantity || 0),
    0
  );

  const deliveredItems = donations.reduce(
    (sum, donation) =>
      sum + Number(donation.deliveredQuantity || 0),
    0
  );

  const statistics = [

    {
      title: "Total Items Offered",
      value: totalItems,
      icon: Gift,
      color: "text-orange-600"
    },

    {
      title: "Unreserved Inventory",
      value: availableItems,
      icon: Package,
      color: "text-green-600"
    },

    {
      title: "Reserved Inventory",
      value: reservedItems,
      icon: Clock,
      color: "text-orange-600"
    },

    {
      title: "Delivered Items",
      value: deliveredItems,
      icon: CheckCircle,
      color: "text-blue-600"
    }

  ];

  const formatDate = (value) => {

    if (!value) {
      return "Not specified";
    }

    return new Date(value).toLocaleString("en-IN", {
      dateStyle: "medium",
      timeStyle: "short"
    });

  };

  return (

    <div className="min-h-screen bg-slate-100 p-6 md:p-10">

      <div className="max-w-7xl mx-auto">

        {/* Header */}

        <div className="flex flex-wrap justify-between items-center gap-4 mb-8">

          <div>

            <h1 className="text-3xl font-bold text-slate-900">
              Donor Dashboard
            </h1>

            <p className="text-slate-500 mt-2">
              Manage donation inventory and pickup availability.
            </p>

          </div>

          <Link
            to="/donate"
            className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-5 py-3 rounded-lg"
          >

            <Plus size={20} />
            Add Donation

          </Link>

        </div>

        {/* Statistics */}

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">

          {statistics.map((stat) => {

            const Icon = stat.icon;

            return (

              <div
                key={stat.title}
                className="bg-white rounded-xl p-6 border border-slate-200"
              >

                <Icon size={28} className={stat.color} />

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

        {/* Donation Inventory */}

        <div className="bg-white rounded-xl p-6 border border-slate-200">

          <h2 className="text-xl font-bold mb-6">
            My Donation Inventory
          </h2>

          {donations.length === 0 ? (

            <div className="text-center py-12 text-slate-500">

              <Package size={48} className="mx-auto mb-4" />

              <p>No donations added yet.</p>

              <Link
                to="/donate"
                className="inline-block mt-4 text-orange-600 font-semibold"
              >

                Create your first donation

              </Link>

            </div>

          ) : (

            <div className="space-y-5">

              {donations.map((donation) => {

                const available = getAvailable(donation);

                const reserved =
                  Number(donation.reservedQuantity || 0);

                const delivered =
                  Number(donation.deliveredQuantity || 0);

                return (

                  <div
                    key={donation.id}
                    className="border border-slate-200 rounded-xl p-6"
                  >

                    <div className="flex flex-wrap justify-between gap-3">

                      <div>

                        <h3 className="text-xl font-bold">
                          {donation.category}
                        </h3>

                        <p className="text-slate-500 mt-1">
                          {donation.location}, {donation.city}
                        </p>

                        <p className="text-sm text-slate-500">
                          Condition: {donation.condition}
                        </p>

                      </div>

                      <span className="self-start bg-orange-100 text-orange-700 rounded-full px-3 py-1 text-sm">

                        {donation.status}

                      </span>

                    </div>

                    {/* Inventory Quantities */}

                    <div className="grid grid-cols-3 gap-3 mt-6">

                      <div className="bg-green-50 rounded-lg p-4">

                        <p className="text-sm text-green-700">
                          Unreserved
                        </p>

                        <h4 className="text-2xl font-bold text-green-600">
                          {available}
                        </h4>

                      </div>

                      <div className="bg-orange-50 rounded-lg p-4">

                        <p className="text-sm text-orange-700">
                          Reserved
                        </p>

                        <h4 className="text-2xl font-bold text-orange-600">
                          {reserved}
                        </h4>

                      </div>

                      <div className="bg-blue-50 rounded-lg p-4">

                        <p className="text-sm text-blue-700">
                          Delivered
                        </p>

                        <h4 className="text-2xl font-bold text-blue-600">
                          {delivered}
                        </h4>

                      </div>

                    </div>

                    {/* Pickup Availability */}

                    <div className="bg-slate-100 rounded-lg p-4 mt-5">

                      <h4 className="font-semibold mb-2">
                        Pickup Availability
                      </h4>

                      <p className="text-sm text-slate-600">

                        From: {formatDate(donation.availableFrom)}

                      </p>

                      <p className="text-sm text-slate-600 mt-2">

                        Before: {formatDate(donation.pickupBy)}

                      </p>

                    </div>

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

export default DonorDashboard;