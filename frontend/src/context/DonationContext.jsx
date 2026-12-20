import { useEffect, useState } from "react";

import { DonationContext } from "./contexts";
import { useAuth } from "./authContext";

import {
  getDonations,
  createDonation
} from "../services/donationService";

export function DonationProvider({ children }) {

  const { user } = useAuth();

  const canRead = user?.role === "donor";

  const [donations, setDonations] = useState([]);

  const [loading, setLoading] = useState(canRead);

  const [error, setError] = useState(null);

  useEffect(() => {

    if (!canRead) return;

    let active = true;

    async function loadDonations() {

      try {

        const data = await getDonations();

        if (active) {
          setDonations(data);
        }

      } catch (err) {

        if (active) {
          setError(err.message);
        }

      } finally {

        if (active) {
          setLoading(false);
        }

      }

    }

    loadDonations();

    return () => {
      active = false;
    };

  }, [canRead]);

  const addDonation = async (donation) => {

    const newDonation = await createDonation(donation);

    setDonations((previous) => [

      ...previous.filter(
        (item) => item.id !== newDonation.id
      ),

      newDonation

    ]);

    return newDonation;

  };

  return (

    <DonationContext.Provider
      value={{
        donations,
        addDonation,
        loading,
        error
      }}
    >

      {children}

    </DonationContext.Provider>

  );

}