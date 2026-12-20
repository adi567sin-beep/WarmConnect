import { Navigate, Link } from "react-router-dom";

import { useAuth } from "../context/authContext";

function ProtectedRoute({ role, children }) {

  const { user, loading } = useAuth();

  if (loading) {

    return (

      <div className="p-10 text-center text-slate-500">
        Checking authentication...
      </div>

    );

  }

  if (!user) {

    return <Navigate to="/login" replace />;

  }

  if (role && user.role !== role) {

    return (

      <div className="p-10 text-center">

        <h1 className="text-2xl font-bold text-red-600">
          Access Denied
        </h1>

        <p className="text-slate-500 mt-3">
          You do not have permission to access this dashboard.
        </p>

        <Link
          to={`/${user.role}`}
          className="inline-block mt-5 text-orange-600 font-semibold"
        >
          Return to Your Dashboard
        </Link>

      </div>

    );

  }

  return children;

}

export default ProtectedRoute;