import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/authContext";

function Login() {

  const navigate = useNavigate();

  const { login } = useAuth();

  const [email, setEmail] = useState("");

  const [password, setPassword] = useState("");

  const [error, setError] = useState("");

  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {

    e.preventDefault();

    setError("");

    setSubmitting(true);

    try {

      const user = await login({
        email,
        password
      });

      navigate(`/${user.role}`, {
        replace: true
      });

    } catch (err) {

      setError(err.message || "Login failed");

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
          Welcome Back
        </h1>

        <p className="text-slate-500 mt-2 mb-6">
          Continue your WarmConnect journey.
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">

          <input
            type="email"
            placeholder="Email Address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputStyle}
            required
          />


          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputStyle}
            autoComplete="current-password"
            required
          />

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

            {submitting ? "Logging in..." : "Login"}

          </button>

        </form>

        <p className="text-sm text-slate-500 mt-4">
          Demo mode — secure authentication is not yet enabled.
        </p>

        <p className="text-center mt-6 text-sm">
          Don't have an account?{" "}
          <Link
            to="/register"
            className="text-orange-600 font-semibold"
          >
            Register
          </Link>
        </p>

      </div>
    </div>
  );
}

export default Login;