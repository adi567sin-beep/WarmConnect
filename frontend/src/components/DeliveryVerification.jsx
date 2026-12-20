import { useState } from "react";

import { ShieldCheck } from "lucide-react";

function DeliveryVerification({ onVerify }) {

  const [code, setCode] = useState("");

  const [loading, setLoading] = useState(false);

  const [error, setError] = useState("");

  const handleVerify = async (e) => {

    e.preventDefault();

    if (loading) return;

    if (!/^\d{4}$/.test(code)) {

      setError("Enter a valid four-digit code.");

      return;

    }

    try {

      setLoading(true);

      setError("");

      const verified = await onVerify(code);

      if (!verified) {

        setError("Delivery verification failed.");

      }

    } catch (err) {

      setError(
        err.message || "Unable to verify delivery."
      );

    } finally {

      setLoading(false);

    }

  };

  return (

    <div className="bg-blue-50 border border-blue-200 rounded-xl p-5">

      <div className="flex items-center gap-3 mb-3">

        <ShieldCheck
          className="text-blue-600"
          size={26}
        />

        <h3 className="font-bold text-blue-700">

          Verify Delivery

        </h3>

      </div>

      <p className="text-sm text-slate-600 mb-4">

        Enter the four-digit verification code
        provided by the receiving shelter.

      </p>

      <form
        onSubmit={handleVerify}
        className="space-y-3"
      >

        <input
          type="text"
          inputMode="numeric"
          autoComplete="off"
          maxLength={4}
          value={code}
          onChange={(e) =>

            setCode(
              e.target.value.replace(/\D/g, "")
            )

          }
          placeholder="Enter 4-digit code"
          className="w-full border border-slate-300 rounded-lg p-3 text-center tracking-widest text-xl"
          disabled={loading}
          required
        />

        {error && (

          <p className="text-red-600 text-sm">

            {error}

          </p>

        )}

        <button
          type="submit"
          disabled={loading || code.length !== 4}
          className="w-full bg-green-600 hover:bg-green-700 text-white py-3 rounded-lg font-semibold disabled:opacity-50"
        >

          {loading
            ? "Verifying..."
            : "Verify & Complete Delivery"}

        </button>

      </form>

    </div>

  );

}

export default DeliveryVerification;