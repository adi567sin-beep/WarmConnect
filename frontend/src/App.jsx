import { Routes, Route } from "react-router-dom";

import Navbar from "./components/Navbar";
import Home from "./pages/Home";
import Register from "./pages/Register";
import Login from "./pages/Login";
import NGODashboard from "./pages/NGODashboard";
import CreateRequest from "./pages/CreateRequest";
import DonorDashboard from "./pages/DonorDashboard";
import AddDonation from "./pages/AddDonation";
import VolunteerDashboard from "./pages/VolunteerDashboard";
import ImpactDashboard from "./pages/ImpactDashboard";
import TonightsPlan from "./pages/TonightsPlan";
import ProtectedRoute from "./components/ProtectedRoute";



function App() {

  return (
    <>
      <Navbar />

      <Routes>

        <Route path="/" element={<Home />} />

        <Route path="/register" element={<Register />} />

        <Route path="/login" element={<Login />} />

        <Route
          path="/donor"
          element={
            <ProtectedRoute role="donor">
              <DonorDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/donate"
          element={
            <ProtectedRoute role="donor">
              <AddDonation />
            </ProtectedRoute>
          }
        />

        <Route
          path="/ngo"
          element={
            <ProtectedRoute role="ngo">
              <NGODashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/request"
          element={
            <ProtectedRoute role="ngo">
              <CreateRequest />
            </ProtectedRoute>
          }
        />

        <Route
          path="/volunteer"
          element={
            <ProtectedRoute role="volunteer">
              <VolunteerDashboard />
            </ProtectedRoute>
          }
        />

        <Route
          path="/impact"
          element={<ImpactDashboard />}
        />
        <Route
          path="/tonights-plan"
          element={
            <ProtectedRoute role="ngo">
              <TonightsPlan />
            </ProtectedRoute>
          }
        />
        <Route
          path="*"
          element={
            <div className="p-10 text-center">
              This page is under development.
            </div>
          }
        />

      </Routes>
    </>
  );
}



export default App;