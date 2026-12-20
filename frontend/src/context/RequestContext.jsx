import { useEffect, useState } from "react";

import { RequestContext } from "./contexts";
import { useAuth } from "./authContext";

import {
  getRequests,
  createRequest
} from "../services/requestService";

export function RequestProvider({ children }) {

  const { user } = useAuth();

  const canRead = user?.role === "ngo";

  const [requests, setRequests] = useState([]);

  const [loading, setLoading] = useState(canRead);

  const [error, setError] = useState(null);

  useEffect(() => {

    if (!canRead) return;

    let active = true;

    async function loadRequests() {

      try {

        const data = await getRequests();

        if (active) {
          setRequests(data);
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

    loadRequests();

    return () => {
      active = false;
    };

  }, [canRead]);

  const addRequest = async (request) => {

    const newRequest = await createRequest(request);

    setRequests((previous) => [

      ...previous.filter(
        (item) => item.id !== newRequest.id
      ),

      newRequest

    ]);

    return newRequest;

  };

  return (

    <RequestContext.Provider
      value={{
        requests,
        addRequest,
        loading,
        error
      }}
    >

      {children}

    </RequestContext.Provider>

  );

}