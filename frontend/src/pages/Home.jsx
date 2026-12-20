import { Link } from "react-router-dom";
import {
    Gift,
    Building2,
    Truck,
    ArrowRight,
    HeartHandshake
} from "lucide-react";

function Home() {
    const roles = [
        {
            title: "Become a Donor",
            description:
                "Donate blankets, jackets and other winter essentials to people who need them.",
            icon: Gift,
            role: "donor"
        },
        {
            title: "Register Your NGO",
            description:
                "Request winter essentials and connect with suitable donors.",
            icon: Building2,
            role: "ngo"
        },
        {
            title: "Become a Volunteer",
            description:
                "Collect and deliver donations to NGOs and shelters.",
            icon: Truck,
            role: "volunteer"
        }
    ];

    return (
        <main className="bg-white">

            {/* Hero Section */}

            <section className="bg-slate-900 text-white px-6 py-24">
                <div className="max-w-7xl mx-auto">

                    <HeartHandshake
                        size={48}
                        className="text-orange-400 mb-6"
                    />

                    <h1 className="text-5xl md:text-7xl font-bold leading-tight max-w-4xl">
                        When Temperatures Drop,
                        <br />
                        <span className="text-orange-400">
                            Nobody Should Be Left Cold.
                        </span>
                    </h1>

                    <p className="mt-6 text-lg text-slate-300 max-w-2xl">
                        WarmConnect connects donors, NGOs and volunteers to
                        coordinate winter relief through weather-aware
                        prioritization, intelligent donation matching and
                        timely delivery.
                    </p>

                    <div className="mt-8 flex flex-wrap gap-4">

                        <Link
                            to="/register?role=donor"
                            className="bg-orange-600 hover:bg-orange-700 px-6 py-3 rounded-lg font-semibold"
                        >
                            Donate Now
                        </Link>
                        <div className="mt-6">

                            <Link
                                to="/tonights-plan"
                                className="inline-flex items-center gap-2 text-orange-400 hover:text-orange-300 font-medium"
                            >
                                Explore Tonight's Relief Plan
                                <ArrowRight size={18} />
                            </Link>

                        </div>

                        <a
                            href="#get-involved"
                            className="border border-slate-400 hover:bg-slate-800 px-6 py-3 rounded-lg"
                        >
                            Get Involved
                        </a>

                    </div>
                </div>
            </section>

            {/* User Role Section */}

            <section
                id="get-involved"
                className="max-w-7xl mx-auto px-6 py-20"
            >

                <h2 className="text-3xl md:text-4xl font-bold text-center text-slate-900">
                    Everyone Can Make a Difference
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mt-12">

                    {roles.map((role) => {
                        const Icon = role.icon;

                        return (
                            <div
                                key={role.role}
                                className="border border-slate-200 rounded-2xl p-8 hover:shadow-lg transition-shadow"
                            >

                                <div className="bg-orange-100 w-14 h-14 rounded-xl flex items-center justify-center">
                                    <Icon size={28} className="text-orange-600" />
                                </div>

                                <h3 className="text-xl font-bold mt-6">
                                    {role.title}
                                </h3>

                                <p className="text-slate-600 mt-3">
                                    {role.description}
                                </p>

                                <Link
                                    to={`/register?role=${role.role}`}
                                    className="flex items-center gap-2 mt-6 font-semibold text-orange-600"
                                >
                                    Get Started <ArrowRight size={18} />
                                </Link>

                            </div>
                        );
                    })}

                </div>
            </section>

        </main>
    );
}

export default Home;