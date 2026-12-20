import { calculatePriority } from "./priorityScore";
import { getDemoWeather } from "../services/weatherService";

// Normalize city names

function normalize(value) {

  return String(value || "").trim().toLowerCase();

}

// Generate a proposed relief plan

export function generateReliefPlan(donations, requests) {

  const now = Date.now();

  // Create temporary inventory

  const inventory = donations.map((donation) => ({

    ...donation,

    availableQuantity: Math.max(

      0,

      Number(donation.quantity) -
      Number(donation.reservedQuantity || 0) -
      Number(donation.deliveredQuantity || 0)

    )

  }));

  // Calculate priorities

  const prioritizedRequests = requests

    .filter(
      (request) =>
        request.fulfilledQuantity < request.quantity
    )

    .map((request) => {

      const weather = getDemoWeather(request.city);

      return {

        ...request,

        weather,

        priorityScore: calculatePriority(
          request,
          weather.minTemperature
        )

      };

    })

    .sort((a, b) =>

      b.priorityScore - a.priorityScore ||

      new Date(a.neededBy) - new Date(b.neededBy)

    );

  // Allocate donations

  const plans = prioritizedRequests.map((request) => {

    const remainingDemand = Math.max(

      0,

      Number(request.quantity) -
      Number(request.fulfilledQuantity || 0) -
      Number(request.allocatedQuantity || 0)

    );

    let shortage = remainingDemand;

    const allocations = [];

    const deadline = new Date(request.neededBy).getTime();

    const deadlineValid =
      Number.isFinite(deadline) && deadline > now;

    if (deadlineValid) {

      for (const donation of inventory) {

        if (shortage <= 0) {
          break;
        }

        const sameCategory =
          donation.category === request.category;

        const sameCity =
          normalize(donation.city) !== "" &&
          normalize(donation.city) === normalize(request.city);

        const availableFrom =
          new Date(donation.availableFrom).getTime();

        const pickupBy =
          new Date(donation.pickupBy).getTime();

        const earliestPickup = Math.max(now, availableFrom);

        const validPickupWindow =

          Number.isFinite(availableFrom) &&
          Number.isFinite(pickupBy) &&

          earliestPickup < Math.min(pickupBy, deadline);

        if (

          !sameCategory ||
          !sameCity ||
          !validPickupWindow ||
          donation.availableQuantity <= 0

        ) {

          continue;

        }

        const allocatedQuantity = Math.min(

          shortage,

          donation.availableQuantity

        );

        allocations.push({

          donationId: donation.id,

          category: donation.category,

          quantity: allocatedQuantity,

          pickupLocation: donation.location,

          deliveryLocation: request.location

        });

        // Reduce temporary inventory

        donation.availableQuantity -= allocatedQuantity;

        // Reduce remaining shortage

        shortage -= allocatedQuantity;

      }

    }

    return {

      requestId: request.id,

      organization: request.organization,

      city: request.city,

      category: request.category,

      weather: request.weather,

      priorityScore: request.priorityScore,

      requiredQuantity: remainingDemand,

      allocatedQuantity: remainingDemand - shortage,

      shortage,

      neededBy: request.neededBy,

      allocations,

      deadlineValid

    };

  });

  return plans;

}