import { useEffect, useState } from "react";
import { useAuth } from "./authContext";
import { VolunteerContext } from "./contexts";

import {
  getTasks,
  updateTask,
  verifyDeliveryCode
} from "../services/volunteerService";

export function VolunteerProvider({ children }) {
  const { user } = useAuth();

const canRead =
  user?.role === "volunteer" ||
  user?.role === "ngo";
  const [tasks, setTasks] = useState([]);

  const [loading, setLoading] = useState(canRead);

  const [error, setError] = useState(null);

  // Load tasks from DynamoDB

  useEffect(() => {
    if (!canRead) return;

    let active = true;

    async function loadTasks() {

      try {

        setError(null);

        const data = await getTasks();

        if (active) {

          setTasks(data);

        }

      } catch (err) {

        if (active) {

          setError(err.message);

          console.error(err);

        }

      } finally {

        if (active) {

          setLoading(false);

        }

      }

    }

    loadTasks();

    return () => {

      active = false;

    };
     
  }, [canRead]);

  // Refresh task records
  
  const refreshTasks = async () => {
      if (!canRead) return false;
    try {

      setError(null);

      const data = await getTasks();

      setTasks(data);

      return true;

    } catch (err) {

      setError(err.message);

      return false;

    }

  };

  // Perform backend task action

  const handleTaskAction = async (id, action) => {

    try {

      setError(null);

      const updatedTask = await updateTask(
        id,
        action
      );

      setTasks((previous) =>

        previous.map((task) =>

          task.id === id

            ? updatedTask

            : task

        )

      );

      return true;

    } catch (err) {

      setError(err.message);

      alert(err.message);

      return false;

    }

  };

  // Accept task

  const acceptTask = (id) => {

    return handleTaskAction(id, "accept");

  };

  // Cancel assignment

  const cancelTask = (id) => {

    return handleTaskAction(id, "cancel");

  };

  // Mark as collected

  const collectTask = (id) => {

    return handleTaskAction(id, "collect");

  };

  // Delivery verification is not implemented yet

  const confirmDelivery = async (id, code) => {

  try {

    setError(null);

    const updatedTask = await verifyDeliveryCode(
      id,
      code
    );

    setTasks((previous) =>

      previous.map((task) =>

        task.id === id
          ? updatedTask
          : task

      )

    );

    return true;

  } catch (err) {

    setError(err.message);

    throw err;

  }

};

  return (

    <VolunteerContext.Provider
      value={{

        tasks,

        loading,

        error,

        refreshTasks,

        acceptTask,

        cancelTask,

        collectTask,

        confirmDelivery

      }}
    >

      {children}

    </VolunteerContext.Provider>

  );

}