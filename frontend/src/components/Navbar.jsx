import { Link, useNavigate } from "react-router-dom";

import {
    HeartHandshake,
    LogOut
} from "lucide-react";

import { useAuth } from "../context/authContext";

function Navbar() {

    const { user, loading, logout } = useAuth();

    const navigate = useNavigate();

    const handleLogout = async () => {

        try {

            await logout();

        } catch {

            alert(
                "Local session cleared, but server logout could not be confirmed."
            );

        } finally {

            navigate("/login", {
                replace: true
            });

        }

    };

    return (

        <nav className="bg-white border-b border-slate-200 sticky top-0 z-50">

            <div className="max-w-7xl mx-auto px-6 py-4 flex flex-wrap items-center justify-between gap-4">

                <Link
                    to="/"
                    className="flex items-center gap-2"
                >

                    <HeartHandshake
                        size={30}
                        className="text-orange-600"
                    />

                    <span className="text-2xl font-bold text-slate-900">

                        Warm<span className="text-orange-600">Connect</span>

                    </span>

                </Link>

                <div className="flex flex-wrap items-center gap-6 text-sm font-medium">

                    <Link
                        to="/"
                        className="hover:text-orange-600"
                    >
                        Home
                    </Link>

                    {user?.role === "ngo" && (

                        <Link
                            to="/tonights-plan"
                            className="hover:text-orange-600"
                        >
                            Tonight's Plan
                        </Link>

                    )}

                    <Link
                        to="/impact"
                        className="hover:text-orange-600"
                    >
                        Our Impact
                    </Link>

                    {!loading && (

                        user ? (

                            <>

                                <Link
                                    to={`/${user.role}`}
                                    className="hover:text-orange-600"
                                >
                                    My Dashboard
                                </Link>

                                <span className="text-slate-600 capitalize">

                                    {user.name} ({user.role})

                                </span>

                                <button
                                    onClick={handleLogout}
                                    className="flex items-center gap-2 bg-orange-600 hover:bg-orange-700 text-white px-4 py-2 rounded-lg"
                                >

                                    <LogOut size={16} />

                                    Logout

                                </button>

                            </>

                        ) : (

                            <>

                                <Link
                                    to="/login"
                                    className="hover:text-orange-600"
                                >
                                    Login
                                </Link>

                                <Link
                                    to="/register"
                                    className="bg-orange-600 hover:bg-orange-700 text-white px-5 py-2.5 rounded-lg"
                                >
                                    Get Started
                                </Link>

                            </>

                        )

                    )}

                </div>

            </div>

        </nav>

    );

}

export default Navbar;