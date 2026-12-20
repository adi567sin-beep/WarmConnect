import { useAuth } from "./authContext";
import { DonationProvider } from "./DonationContext";
import { RequestProvider } from "./RequestContext";
import { VolunteerProvider } from "./VolunteerContext";
import App from "../App";

export default function DataProviders() {

  const { user } = useAuth();

  return (
    <DonationProvider key={user?.id || "guest"}>
      <RequestProvider>
        <VolunteerProvider>
          <App />
        </VolunteerProvider>
      </RequestProvider>
    </DonationProvider>
  );
}