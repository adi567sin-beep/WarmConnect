import { apiRequest } from "./api";

export async function getImpact() {

    const result = await apiRequest("/impact");

    return result.impact;

}