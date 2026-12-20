const { authorize } = require("../utils/authorization");
const { randomUUID } = require("node:crypto");
const { normalizeCity } = require("../utils/normalizeCity");
const {
    ScanCommand,
    TransactWriteCommand
} = require("@aws-sdk/lib-dynamodb");

const { db } = require("../config/database");

const { response } = require("../utils/response");

const {
    calculatePriority
} = require("../utils/priorityScore");

const {
    handler: weatherHandler
} = require("./weather");

const DONATIONS_TABLE = "WarmConnectDonations";
const REQUESTS_TABLE = "WarmConnectRequests";
const TASKS_TABLE = "WarmConnectTasks";

// Normalize text

function normalize(value) {

    return normalizeCity(value);

}

// Retrieve all records

async function scanTable(tableName) {

    const items = [];

    let lastKey;

    do {

        const result = await db.send(
            new ScanCommand({

                TableName: tableName,

                ConsistentRead: true,

                ExclusiveStartKey: lastKey

            })
        );

        items.push(...(result.Items || []));

        lastKey = result.LastEvaluatedKey;

    } while (lastKey);

    return items;

}

// Reuse the existing weather Lambda logic

async function loadWeather(city) {

    const result = await weatherHandler({

        queryStringParameters: { city }

    });

    const data = JSON.parse(result.body);

if (!data.success) {
    throw new Error(
        `Weather unavailable for ${city}: ${
            data.message || "Unknown weather error"
        }`
    );
}

    return {

        ...data.weather,

        city: data.weather.displayCity,

        minTemperature: data.weather.temperature,

        isDemo: false

    };

}

// Generate matching plan

async function generatePlan(donations, requests) {

    const now = Date.now();

    const inventory = donations.map((donation) => ({

        ...donation,

        availableQuantity: Math.max(

            0,

            donation.quantity -
            donation.reservedQuantity -
            donation.deliveredQuantity

        )

    }));

    inventory.sort(
        (a, b) =>
            Date.parse(a.pickupBy) -
            Date.parse(b.pickupBy)
    );

    const activeRequests = requests.filter(

        (request) =>

            request.quantity -
            request.fulfilledQuantity -
            request.reservedQuantity > 0 &&

            Date.parse(request.neededBy) > now

    );

    // Fetch weather once per city

    const cities = [

        ...new Set(

            activeRequests.map(
                (request) => normalize(request.city)
            )

        )

    ];

    const weatherEntries = await Promise.all(
        cities.map(async (city) => [

            city,

            await loadWeather(city)

        ])
    );

    const weatherByCity = Object.fromEntries(
        weatherEntries
    );

    // Rank requests

    const prioritizedRequests = activeRequests
        .map((request) => {

            const weather =
                weatherByCity[normalize(request.city)];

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

            Date.parse(a.neededBy) -
            Date.parse(b.neededBy)

        );

    // Match available inventory

    const plans = prioritizedRequests.map((request) => {

        const requiredQuantity =

            request.quantity -
            request.fulfilledQuantity -
            request.reservedQuantity;

        let shortage = requiredQuantity;

        const allocations = [];

        const tonightEnd = Date.parse(
            `${request.weather.forecastEnd}+05:30`
        );

        const deadline = Math.min(

            Date.parse(request.neededBy),

            tonightEnd

        );

        for (const donation of inventory) {

            if (shortage <= 0) break;

            if (donation.availableQuantity <= 0) continue;

            if (
                donation.category !== request.category
            ) continue;

            if (
                normalize(donation.city) !==
                normalize(request.city)
            ) continue;

            const earliestPickup = Math.max(

                now,

                Date.parse(donation.availableFrom)

            );

            const pickupDeadline = Math.min(

                Date.parse(donation.pickupBy),

                deadline - 30 * 60 * 1000

            );

            if (
                !Number.isFinite(earliestPickup) ||
                !Number.isFinite(pickupDeadline) ||
                earliestPickup >= pickupDeadline
            ) continue;

            const quantity = Math.min(

                shortage,

                donation.availableQuantity

            );

            allocations.push({

                donationId: donation.id,

                category: donation.category,

                quantity,

                pickupLocation: donation.location,

                deliveryLocation: request.location,

                availableFrom:
                    new Date(earliestPickup).toISOString(),

                pickupBy:
                    new Date(pickupDeadline).toISOString(),

                neededBy:
                    new Date(deadline).toISOString()

            });

            donation.availableQuantity -= quantity;

            shortage -= quantity;

        }

        return {

            requestId: request.id,

            organization: request.organization,

            category: request.category,

            city: request.city,

            weather: request.weather,

            priorityScore: request.priorityScore,

            requiredQuantity,

            allocatedQuantity:
                requiredQuantity - shortage,

            shortage,

            neededBy: request.neededBy,

            deadlineValid: deadline > now,

            allocations

        };

    });

    return plans;

}

// Reserve inventory and generate tasks

async function reservePlan(
    plans,
    donations,
    requests
) {

    const donationTotals = new Map();

    const requestTotals = new Map();

    const tasks = [];

    for (const plan of plans) {

        for (const allocation of plan.allocations) {

            donationTotals.set(

                allocation.donationId,

                (donationTotals.get(
                    allocation.donationId
                ) || 0) + allocation.quantity

            );

            requestTotals.set(

                plan.requestId,

                (requestTotals.get(
                    plan.requestId
                ) || 0) + allocation.quantity

            );

            tasks.push({

                id: randomUUID(),

                requestId: plan.requestId,

                donationId: allocation.donationId,

                organization: plan.organization,

                city: plan.city,

                category: allocation.category,

                quantity: allocation.quantity,

                pickupLocation:
                    allocation.pickupLocation,

                deliveryLocation:
                    allocation.deliveryLocation,

                availableFrom: allocation.availableFrom,

                pickupBy: allocation.pickupBy,

                neededBy: allocation.neededBy,

                priorityScore: plan.priorityScore,

                status: "Available",

                verified: false,

                isDemo: false,

                createdAt: new Date().toISOString()

            });

        }

    }

    const transaction = [];

    // Update donor inventory

    for (const [id, quantity] of donationTotals) {

        const donation = donations.find(
            (item) => item.id === id
        );

        transaction.push({

            Update: {

                TableName: DONATIONS_TABLE,

                Key: { id },

                UpdateExpression:
                    "SET reservedQuantity = :newReserved",

                ConditionExpression:
                    "#qty = :total AND reservedQuantity = :oldReserved AND deliveredQuantity = :delivered",

                ExpressionAttributeNames: {
                    "#qty": "quantity"
                },

                ExpressionAttributeValues: {

                    ":total": donation.quantity,

                    ":oldReserved":
                        donation.reservedQuantity,

                    ":delivered":
                        donation.deliveredQuantity,

                    ":newReserved":
                        donation.reservedQuantity + quantity

                }

            }

        });

    }

    // Update NGO reserved quantities

    for (const [id, quantity] of requestTotals) {

        const request = requests.find(
            (item) => item.id === id
        );

        transaction.push({

            Update: {

                TableName: REQUESTS_TABLE,

                Key: { id },

                UpdateExpression:
                    "SET reservedQuantity = :newReserved",

                ConditionExpression:
                    "#qty = :total AND reservedQuantity = :oldReserved AND fulfilledQuantity = :fulfilled",

                ExpressionAttributeNames: {
                    "#qty": "quantity"
                },

                ExpressionAttributeValues: {

                    ":total": request.quantity,

                    ":oldReserved":
                        request.reservedQuantity,

                    ":fulfilled":
                        request.fulfilledQuantity,

                    ":newReserved":
                        request.reservedQuantity + quantity

                }

            }

        });

    }

    // Create volunteer tasks

    for (const task of tasks) {

        transaction.push({

            Put: {

                TableName: TASKS_TABLE,

                Item: task,

                ConditionExpression:
                    "attribute_not_exists(id)"

            }

        });

    }

    if (transaction.length === 0) {

        return [];

    }

    if (transaction.length > 100) {

        throw new Error(
            "Plan exceeds transaction size limit"
        );

    }

    await db.send(
        new TransactWriteCommand({

            TransactItems: transaction

        })
    );

    return tasks;

}

// Rematch requests affected by expired tasks

exports.rematchRequests = async (requestIds) => {

    if (requestIds.length === 0) {

        return {
            plans: [],
            tasks: []
        };

    }

    const [allDonations, requests] = await Promise.all([

        scanTable(DONATIONS_TABLE),

        scanTable(REQUESTS_TABLE)

    ]);

    const donations = allDonations.filter(
        (donation) => Boolean(donation.ownerId)
    );

    const affectedRequests = requests.filter(

        (request) =>

            Boolean(request.ownerId) &&

            requestIds.includes(request.id)

    );

    const plans = await generatePlan(

        donations,

        affectedRequests

    );

    const tasks = await reservePlan(

        plans,

        donations,

        affectedRequests

    );

    return {
        plans,
        tasks
    };

};

// Lambda handler

exports.handler = async (event) => {

    try {

        const { user, error } = await authorize(
            event,
            ["ngo"]
        );

        if (error) return error;

        let body;

        try {

            body = JSON.parse(event.body || "{}");

        } catch {

            return response(400, {

                success: false,

                message: "Invalid JSON request"

            });

        }

        const mode = body?.mode || "preview";

        if (!["preview", "reserve"].includes(mode)) {

            return response(400, {

                success: false,

                message: "Invalid matching mode"

            });

        }

        const [allDonations, allRequests] = await Promise.all([

            scanTable(DONATIONS_TABLE),

            scanTable(REQUESTS_TABLE)

        ]);

        // Use donations with authenticated owners

        const donations = allDonations.filter(
            (donation) => Boolean(donation.ownerId)
        );

        // NGO can generate plans only for its own requests

        const requests = allRequests.filter(
            (request) => request.ownerId === user.id
        );

        const plans = await generatePlan(

            donations,

            requests

        );

        const tasks = mode === "reserve"

            ? await reservePlan(
                plans,
                donations,
                requests
            )

            : [];

        return response(200, {

            success: true,

            mode,

            plans,

            tasksCreated: tasks.length,

            tasks

        });

    } catch (error) {

        console.error(error);

        if (
            error.name === "TransactionCanceledException"
        ) {

            return response(409, {

                success: false,

                message:
                    "Inventory changed. Regenerate the relief plan."

            });

        }

        return response(500, {

            success: false,

            message: "Unable to generate relief plan"

        });

    }

};