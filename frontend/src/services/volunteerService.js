import { apiRequest } from "./api";

export async function getTasks() {

  const result = await apiRequest("/tasks");

  return result.tasks;

}

export async function updateTask(id, action) {

  const result = await apiRequest(`/tasks/${id}`, {

    method: "PATCH",

    body: JSON.stringify({

      action

    })

  });

  return result.task;

}

export async function generateDeliveryCode(id) {

  return apiRequest(`/tasks/${id}/code`, {

    method: "POST",

    body: JSON.stringify({})

  });

}

export async function verifyDeliveryCode(id, code) {

  const result = await apiRequest(`/tasks/${id}/verify`, {

    method: "POST",

    body: JSON.stringify({

      code

    })

  });

  return result.task;

}