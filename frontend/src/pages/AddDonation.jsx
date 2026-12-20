import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useDonations } from "../context/contexts";

function AddDonation() {

  const navigate = useNavigate();

  const { addDonation } = useDonations();

  const [isSubmitting, setIsSubmitting] = useState(false);

  const [formData, setFormData] = useState({

    category: "",
    quantity: "",
    condition: "",
    city: "",
    location: "",
    availableFrom: "",
    pickupBy: "",
    description: ""

  });

  const handleChange = (e) => {

    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value
    }));

  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    if (isSubmitting) return;

    const availableFrom = new Date(formData.availableFrom);

    const pickupBy = new Date(formData.pickupBy);

    if (
      Number.isNaN(availableFrom.getTime()) ||
      Number.isNaN(pickupBy.getTime()) ||
      pickupBy <= availableFrom ||
      pickupBy.getTime() <= Date.now()
    ) {

      alert("Please select a valid pickup availability window.");

      return;

    }

    if (!formData.city.trim()) {

      alert("Please enter a valid city.");

      return;

    }

    try {

      setIsSubmitting(true);

      await addDonation({

        ...formData,

        quantity: Number(formData.quantity),

        city: formData.city.trim(),

        availableFrom: availableFrom.toISOString(),

        pickupBy: pickupBy.toISOString()

      });

      navigate("/donor");

    } catch (error) {

      alert(error.message || "Unable to submit donation.");

    } finally {

      setIsSubmitting(false);

    }

  };

  const inputStyle =
    "w-full rounded-lg border border-slate-300 px-4 py-3 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100";

  return (

    <div className="min-h-screen bg-slate-100 px-4 py-10">

      <div className="max-w-xl mx-auto bg-white rounded-2xl shadow p-8">

        <h1 className="text-3xl font-bold">
          Add Donation
        </h1>

        <p className="text-slate-500 mt-2 mb-6">
          Share winter essentials with those in need.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5">

          <div>

            <label className="block mb-2 font-medium">
              Item Category
            </label>

            <select
              name="category"
              value={formData.category}
              onChange={handleChange}
              className={inputStyle}
              required
            >

              <option value="">Select Category</option>
              <option value="Blanket">Blanket</option>
              <option value="Jacket">Jacket</option>
              <option value="Sweater">Sweater</option>
              <option value="Gloves">Gloves</option>
              <option value="Socks">Socks</option>
              <option value="Winter Cap">Winter Cap</option>

            </select>

          </div>

          <div>

            <label className="block mb-2 font-medium">
              Quantity
            </label>

            <input
              type="number"
              name="quantity"
              min="1"
              step="1"
              placeholder="Enter quantity"
              value={formData.quantity}
              onChange={handleChange}
              className={inputStyle}
              required
            />

          </div>

          <div>

            <label className="block mb-2 font-medium">
              Item Condition
            </label>

            <select
              name="condition"
              value={formData.condition}
              onChange={handleChange}
              className={inputStyle}
              required
            >

              <option value="">Select Condition</option>
              <option value="New">New</option>
              <option value="Like New">Like New</option>
              <option value="Good">Good</option>

            </select>

          </div>

          <div>

            <label className="block mb-2 font-medium">
              City
            </label>

            <input
              name="city"
              value={formData.city}
              onChange={handleChange}
              placeholder="Example: Bengaluru"
              className={inputStyle}
              required
            />

          </div>

          <div>

            <label className="block mb-2 font-medium">
              Collection Location
            </label>

            <input
              name="location"
              value={formData.location}
              onChange={handleChange}
              placeholder="Example: Yelahanka"
              className={inputStyle}
              required
            />

          </div>

          <div>

            <label className="block mb-2 font-medium">
              Available for Pickup From
            </label>

            <input
              type="datetime-local"
              name="availableFrom"
              value={formData.availableFrom}
              onChange={handleChange}
              className={inputStyle}
              required
            />

          </div>

          <div>

            <label className="block mb-2 font-medium">
              Pickup Deadline
            </label>

            <input
              type="datetime-local"
              name="pickupBy"
              value={formData.pickupBy}
              onChange={handleChange}
              className={inputStyle}
              required
            />

            <p className="text-sm text-slate-500 mt-2">
              Specify the latest time a volunteer can
              collect your donation, using your local time.
            </p>

          </div>

          <div>

            <label className="block mb-2 font-medium">
              Additional Description
            </label>

            <textarea
              name="description"
              value={formData.description}
              onChange={handleChange}
              placeholder="Additional details about the items"
              rows="3"
              className={inputStyle}
            />

          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-lg py-3 disabled:opacity-50 disabled:cursor-not-allowed"
          >

            {isSubmitting ? "Submitting..." : "Submit Donation"}

          </button>

          <Link
            to="/donor"
            className="block text-center text-slate-500"
          >

            Back to Dashboard

          </Link>

        </form>

      </div>

    </div>

  );
}

export default AddDonation;