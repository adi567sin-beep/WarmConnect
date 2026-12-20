const { ScanCommand } = require("@aws-sdk/lib-dynamodb");

const { db } = require("../config/database");

const { response } = require("../utils/response");

const {
    calculatePriority
} = require("../utils/priorityScore");

const {
    handler: weatherHandler
} = require("./weather");

async function scanTable(tableName) {

    const items = [];

    let lastKey;

    do {

        const result = await db.send(

            new ScanCommand({

                TableName: tableName,

                ExclusiveStartKey: lastKey

            })

        );

        items.push(...(result.Items || []));

        lastKey = result.LastEvaluatedKey;

    } while (lastKey);

    return items;

}

function sum(items, field) {

    return items.reduce(

        (total, item) =>
            total + Number(item[field] || 0),

        0

    );

}

function percentage(numerator, denominator) {

    return denominator === 0

        ? null

        : Math.min(
            100,
            Math.round(
                numerator / denominator * 100
            )
        );

}

function normalize(city) {

    return String(city || "")
        .trim()
        .toLowerCase();

}

exports.handler = async (event) => {

    try {

        if (event.httpMethod !== "GET") {

            return response(405, {

                success: false,

                message: "Method not allowed"

            });

        }

        const [donations, requests, tasks] =
            await Promise.all([

                scanTable("WarmConnectDonations"),

                scanTable("WarmConnectRequests"),

                scanTable("WarmConnectTasks")

            ]);

        const verified = tasks.filter(

            (task) =>

                task.status === "Delivered" &&

                task.verified === true &&

                !task.isDemo

        );

        const onTimeDeliveries = verified.filter(

            (task) => task.onTime === true

        ).length;

        const recovered = tasks.filter(

            (task) =>

                task.status === "Expired" &&

                task.expiredAt &&

                !task.isDemo

        );

        const categoryStats = Object.create(null);

        for (const donation of donations) {

            categoryStats[donation.category] =

                (categoryStats[donation.category] || 0) +

                Number(donation.quantity);

        }

        // Live weather classification

        const cities = [...new Set(

            requests.map(
                (request) => normalize(request.city)
            ).filter(Boolean)

        )];

        const weatherByCity = new Map();

        await Promise.all(cities.map(async (city) => {

            try {

                const result = await weatherHandler({

                    queryStringParameters: { city }

                });

                const data = JSON.parse(result.body);

                if (
                    data.success &&
                    Number.isFinite(data.weather?.temperature)
                ) {

                    weatherByCity.set(

                        city,

                        data.weather.temperature

                    );

                }

            } catch {

                // Exclude unavailable forecasts

            }

        }));

        const requestsWithWeather = requests.filter(

            (request) =>
                weatherByCity.has(normalize(request.city))

        );

        const highPriorityRequests =
            requestsWithWeather.filter((request) => {

                const temperature =
                    weatherByCity.get(normalize(request.city));

                return calculatePriority(

                    {
                        ...request,
                        fulfilledQuantity: 0
                    },

                    temperature

                ) >= 65;

            });

        const highPriorityRequired = sum(
            highPriorityRequests,
            "quantity"
        );

        const highPriorityFulfilled = sum(
            highPriorityRequests,
            "fulfilledQuantity"
        );

        const totalRequested = sum(
            requests,
            "quantity"
        );

        const fulfilledQuantity = sum(
            requests,
            "fulfilledQuantity"
        );

        // Only aggregate data is returned

        return response(200, {

            success: true,

            impact: {

                donationListings: donations.length,

                totalItems: sum(donations, "quantity"),

                requestCount: requests.length,

                fulfilledRequests: requests.filter(
                    (request) => request.status === "Fulfilled"
                ).length,

                totalRequested,

                fulfilledQuantity,

                deliveredItems: sum(verified, "quantity"),

                verifiedDeliveryCount: verified.length,

                onTimeDeliveries,

                onTimeRate: percentage(
                    onTimeDeliveries,
                    verified.length
                ),

                fulfillmentRate: percentage(
                    fulfilledQuantity,
                    totalRequested
                ) ?? 0,

                highPriorityRequired,

                highPriorityFulfilled,

                highPriorityRate: percentage(
                    highPriorityFulfilled,
                    highPriorityRequired
                ),

                weatherCoverage: requestsWithWeather.length,

                categoryStats,

                recoveredTaskCount: recovered.length,

                recoveredItems: sum(recovered, "quantity"),

                verifiedHighPriorityItems: sum(

                    verified.filter(
                        (task) => Number(task.priorityScore) >= 65
                    ),

                    "quantity"

                )

            }

        });

    } catch (error) {

        console.error(error);

        return response(500, {

            success: false,

            message: "Unable to load impact statistics"

        });

    }

};