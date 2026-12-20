import { useState } from "react";
import {
  Link,
  useNavigate,
  useSearchParams
} from "react-router-dom";
import { registerUser } from "../services/authService";

function Register() {

  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const validRoles = ["donor", "ngo", "volunteer"];
  const requestedRole = searchParams.get("role");
  const [error, setError] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    city: "",
    organization: "",
    password: "",
    role: validRoles.includes(requestedRole)
      ? requestedRole
      : "donor"
  });

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {

    e.preventDefault();

    setError("");

    setSubmitting(true);

    try {

      await registerUser(formData);

      navigate("/login");

    } catch (err) {

      setError(
        err.message || "Registration failed"
      );

    } finally {

      setSubmitting(false);

    }

  };

  const inputStyle =
    "w-full border border-slate-300 rounded-lg px-4 py-3 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100";

  return (
    <div className="min-h-screen bg-slate-100 flex items-center justify-center px-4 py-12">

      <div className="bg-white w-full max-w-md p-8 rounded-2xl shadow-lg">

        <h1 className="text-3xl font-bold text-slate-900">
          Create Account
        </h1>

        <p className="text-slate-500 mt-2 mb-6">
          Join the WarmConnect community.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">

          <div>
            <label className="block font-medium mb-2">
              Register As
            </label>

            <select
              name="role"
              value={formData.role}
              onChange={handleChange}
              className={inputStyle}
            >
              <option value="donor">Donor</option>
              <option value="ngo">NGO / Shelter</option>
              <option value="volunteer">Volunteer</option>
            </select>
          </div>

          <input
            name="name"
            placeholder="Full Name"
            value={formData.name}
            onChange={handleChange}
            className={inputStyle}
            required
          />

          {formData.role === "ngo" && (
            <input
              name="organization"
              placeholder="Organization Name"
              value={formData.organization}
              onChange={handleChange}
              className={inputStyle}
              required
            />
          )}

          <input
            type="email"
            name="email"
            placeholder="Email Address"
            value={formData.email}
            onChange={handleChange}
            className={inputStyle}
            required
          />

          <input
            name="city"
            placeholder="City"
            value={formData.city}
            onChange={handleChange}
            className={inputStyle}
            required
          />

          <input
            type="password"
            name="password"
            placeholder="Create Password"
            value={formData.password}
            onChange={handleChange}
            className={inputStyle}
            minLength={15}
            maxLength={128}
            autoComplete="new-password"
            required
          />

          <p className="text-xs text-slate-500">
            Use at least 15 characters.
          </p>

          {error && (

            <p className="text-sm text-red-600">
              {error}
            </p>

          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-orange-600 hover:bg-orange-700 text-white font-semibold rounded-lg py-3 disabled:opacity-50"
          >

            {submitting ? "Creating Account..." : "Create Account"}

          </button>

        </form>

        <p className="text-sm text-slate-500 mt-4">
          Demo registration. Authentication will be enabled
          after backend integration.
        </p>

        <p className="text-center mt-6 text-sm">
          Already have an account?{" "}
          <Link
            to="/login"
            className="text-orange-600 font-semibold"
          >
            Login
          </Link>
        </p>

      </div>
    </div>
  );
}

export default Register;