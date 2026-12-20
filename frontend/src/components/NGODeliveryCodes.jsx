import { useState } from "react";

import {
  ShieldCheck,
  RefreshCw
} from "lucide-react";

import { useVolunteers } from "../context/contexts";

import {
  generateDeliveryCode
} from "../services/volunteerService";

function NGODeliveryCodes() {

  const {
    tasks,
    refreshTasks
  } = useVolunteers();

  const [codes, setCodes] = useState({});

  const [generatingId, setGeneratingId] =
    useState(null);

  const [error, setError] = useState("");

  const collectedTasks = tasks.filter(

    (task) =>

      task.status === "Collected" &&
      !task.isDemo

  );

  const handleGenerate = async (id) => {

    if (generatingId) return;

    try {

      setGeneratingId(id);

      setError("");

      const result = await generateDeliveryCode(id);

      setCodes((previous) => ({

        ...previous,

        [id]: {

          code: result.code,

          expiresAt: result.expiresAt

        }

      }));

    } catch (err) {

      setError(err.message);

    } finally {

      setGeneratingId(null);

    }

  };

  return (

    <div className="bg-white border border-slate-200 rounded-xl p-6 mb-8">

      <div className="flex justify-between items-center gap-3 mb-5">

        <div className="flex items-center gap-3">

          <ShieldCheck className="text-green-600" />

          <h2 className="text-xl font-bold">

            Delivery Verification

          </h2>

        </div>

        <button
          onClick={refreshTasks}
          className="flex items-center gap-2 text-slate-600"
        >

          <RefreshCw size={18} />

          Refresh

        </button>

      </div>

      {error && (

        <p className="text-red-600 mb-4">

          {error}

        </p>

      )}

      {collectedTasks.length === 0 ? (

        <p className="text-slate-500">

          No deliveries awaiting verification.

        </p>

      ) : (

        <div className="space-y-4">

          {collectedTasks.map((task) => (

            <div
              key={task.id}
              className="border border-slate-200 rounded-xl p-5"
            >

              <h3 className="font-bold">

                {task.quantity} × {task.category}

              </h3>

              <p className="text-sm text-slate-500 mt-2">

                {task.organization} — {task.deliveryLocation}

              </p>

              <button
                onClick={() => handleGenerate(task.id)}
                disabled={generatingId !== null}
                className="mt-4 bg-orange-600 text-white px-4 py-2 rounded-lg disabled:opacity-50"
              >

                {generatingId === task.id
                  ? "Generating..."
                  : "Generate Delivery Code"}

              </button>

              {codes[task.id] && (

                <div className="bg-green-50 border border-green-200 rounded-lg p-5 mt-4">

                  <p className="text-sm text-green-700">

                    Share this code with the volunteer
                    only after receiving the items.

                  </p>

                  <h2 className="text-4xl font-bold tracking-widest text-green-700 mt-3">

                    {codes[task.id].code}

                  </h2>

                  <p className="text-sm text-slate-500 mt-3">

                    Expires at:{" "}

                    {new Date(
                      codes[task.id].expiresAt
                    ).toLocaleTimeString("en-IN")}

                  </p>

                </div>

              )}

            </div>

          ))}

        </div>

      )}

    </div>

  );

}

export default NGODeliveryCodes;