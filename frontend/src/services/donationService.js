import { apiRequest } from "./api";

export async function getDonations() {

  const data = await apiRequest("/donations");

  return data.donations;

}

export async function createDonation(donation) {

  const data = await apiRequest("/donations", {

    method: "POST",

    body: JSON.stringify(donation)

  });

  return data.donation;

}