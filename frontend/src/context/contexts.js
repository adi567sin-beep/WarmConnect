import { createContext, useContext } from "react";

export const DonationContext = createContext();

export const RequestContext = createContext();

export const VolunteerContext = createContext();

export function useDonations() {
  return useContext(DonationContext);
}

export function useRequests() {
  return useContext(RequestContext);
}

export function useVolunteers() {
  return useContext(VolunteerContext);
}