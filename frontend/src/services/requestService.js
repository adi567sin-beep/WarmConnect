import { apiRequest } from "./api";

export async function getRequests() {

  const data = await apiRequest("/requests");

  return data.requests;

}

export async function createRequest(request) {

  const data = await apiRequest("/requests", {

    method: "POST",

    body: JSON.stringify(request)

  });

  return data.request;

}