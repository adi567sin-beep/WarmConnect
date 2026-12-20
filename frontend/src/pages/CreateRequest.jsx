import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useRequests } from "../context/contexts";



function CreateRequest() {

    const navigate = useNavigate();
    const { addRequest } = useRequests();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [formData, setFormData] = useState({
        organization: "",
        category: "",
        quantity: "",
        urgency: "Medium",
        city: "",
        location: "",
        neededBy: "",
        description: ""
    });

    // Handle form input changes

    const handleChange = (e) => {

        setFormData((previous) => ({
            ...previous,
            [e.target.name]: e.target.value
        }));

    };

    // Handle request submission

    const handleSubmit = async (e) => {

        e.preventDefault();

        if (isSubmitting) return;

        const deadline = new Date(formData.neededBy);

        if (
            Number.isNaN(deadline.getTime()) ||
            deadline.getTime() <= Date.now()
        ) {

            alert("Please select a valid future delivery deadline.");

            return;

        }

        if (!formData.city.trim()) {

            alert("Please enter a valid shelter city.");

            return;

        }

        try {

            setIsSubmitting(true);

            await addRequest({

                ...formData,

                quantity: Number(formData.quantity),

                city: formData.city.trim(),

                neededBy: deadline.toISOString()

            });

            navigate("/ngo");

        } catch (error) {

            alert(error.message || "Unable to create request.");

        } finally {

            setIsSubmitting(false);

        }

    };

    const inputStyle =
        "w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100";








    return (
        <div className="min-h-screen bg-slate-100 px-4 py-10">

            <div className="max-w-xl mx-auto bg-white p-8 rounded-2xl shadow">

                <h1 className="text-3xl font-bold">
                    Create Request
                </h1>

                <p className="text-slate-500 mt-2 mb-6">
                    Request winter essentials for your community.
                </p>

                <form onSubmit={handleSubmit} className="space-y-5">

                    <div>
                        <label className="block font-medium mb-2">
                            Organization Name
                        </label>

                        <input
                            name="organization"
                            value={formData.organization}
                            onChange={handleChange}
                            placeholder="NGO / Shelter Name"
                            className={inputStyle}
                            required
                        />
                    </div>

                    <div>
                        <label className="block font-medium mb-2">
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
                        <label className="block font-medium mb-2">
                            Required Quantity
                        </label>

                        <input
                            type="number"
                            min="1"
                            step="1"
                            name="quantity"
                            value={formData.quantity}
                            onChange={handleChange}
                            placeholder="Enter required quantity"
                            className={inputStyle}
                            required
                        />
                    </div>

                    <div>
                        <label className="block font-medium mb-2">
                            Urgency Level
                        </label>

                        <select
                            name="urgency"
                            value={formData.urgency}
                            onChange={handleChange}
                            className={inputStyle}
                        >
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                        </select>
                    </div>

                    <div>
                        <label className="block font-medium mb-2">
                            Delivery Location
                        </label>

                        <input
                            name="location"
                            value={formData.location}
                            onChange={handleChange}
                            placeholder="Example: Yelahanka, Bengaluru"
                            className={inputStyle}
                            required
                        />
                    </div>

                    <div>
                        <label className="block font-medium mb-2">
                            Delivery Deadline
                        </label>

                        <input
                            type="datetime-local"
                            name="neededBy"
                            value={formData.neededBy}
                            onChange={handleChange}
                            className={inputStyle}
                            required
                        />

                        <p className="text-sm text-slate-500 mt-2">
                            Specify when the winter essentials must reach
                            your shelter, using your local time.
                        </p>
                    </div>

                    <div>
                        <label className="block font-medium mb-2">
                            Shelter City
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
                        <label className="block font-medium mb-2">
                            Additional Requirements
                        </label>

                        <textarea
                            name="description"
                            value={formData.description}
                            onChange={handleChange}
                            placeholder="Describe your requirements"
                            rows="3"
                            className={inputStyle}
                        />
                    </div>

                    <button
                        type="submit"
                        disabled={isSubmitting}
                        className="w-full bg-orange-600 hover:bg-orange-700 py-3 rounded-lg text-white font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                    >

                        {isSubmitting ? "Submitting..." : "Submit Request"}

                    </button>

                    <Link
                        to="/ngo"
                        className="block text-center text-slate-500"
                    >
                        Back to Dashboard
                    </Link>

                </form>

            </div>

        </div>
    );
}

export default CreateRequest;