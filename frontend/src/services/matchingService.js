import { apiRequest } from "./api";

export async function generateMatchingPlan() {

  return apiRequest("/matching", {

    method: "POST",

    body: JSON.stringify({

      mode: "preview"

    })

  });

}

export async function reserveMatchingPlan() {

  return apiRequest("/matching", {

    method: "POST",

    body: JSON.stringify({

      mode: "reserve"

    })

  });

}