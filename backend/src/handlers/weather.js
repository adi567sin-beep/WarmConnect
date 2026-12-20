const {
    GetCommand,
    PutCommand
} = require("@aws-sdk/lib-dynamodb");

const { db } = require("../config/database");

const { response } = require("../utils/response");

const TABLE_NAME = "WarmConnectWeather";

const CACHE_DURATION = 30 * 60 * 1000;

const { normalizeCity } = require("../utils/normalizeCity");
// Fetch JSON from external API

async function fetchJson(url) {

    const result = await fetch(url, {
        signal: AbortSignal.timeout(8000)
    });

    if (!result.ok) {
        throw new Error(`Weather API error: ${result.status}`);
    }

    return result.json();

}

// Lambda handler

exports.handler = async (event) => {

    try {

        const city =
            event.queryStringParameters?.city?.trim();

        if (!city || city.length > 100) {

            return response(400, {
                success: false,
                message: "A valid city is required"
            });

        }

        const cityKey = normalizeCity(city);

        // Calculate tonight's date in IST

        const today = new Date(
            Date.now() + 330 * 60 * 1000
        ).toISOString().slice(0, 10);

        const tomorrow = new Date(
            Date.parse(`${today}T00:00:00Z`) +
            24 * 60 * 60 * 1000
        ).toISOString().slice(0, 10);

        // Check cached weather

        const cached = await db.send(
            new GetCommand({

                TableName: TABLE_NAME,

                Key: {
                    city: cityKey
                }

            })
        );

        if (
            cached.Item &&
            cached.Item.forecastDate === today &&
            Date.now() - Date.parse(cached.Item.fetchedAt)
                < CACHE_DURATION
        ) {

            return response(200, {

                success: true,

                cached: true,

                weather: cached.Item

            });

        }

        // Find city coordinates

        const geoUrl = new URL(
            "https://geocoding-api.open-meteo.com/v1/search"
        );

        geoUrl.searchParams.set("name", cityKey);
        geoUrl.searchParams.set("countryCode", "IN");
        geoUrl.searchParams.set("count", "10");
        geoUrl.searchParams.set("language", "en");

        const geoData = await fetchJson(geoUrl);

        const place = geoData.results?.find(
            (item) => item.country_code === "IN"
        );

        if (!place) {

            return response(404, {
                success: false,
                message: "City not found in India"
            });

        }

        // Retrieve hourly weather forecast

        const forecastUrl = new URL(
            "https://api.open-meteo.com/v1/forecast"
        );

        forecastUrl.searchParams.set(
            "latitude", String(place.latitude)
        );

        forecastUrl.searchParams.set(
            "longitude", String(place.longitude)
        );

        forecastUrl.searchParams.set(
            "hourly", "temperature_2m"
        );

        forecastUrl.searchParams.set(
            "timezone", "Asia/Kolkata"
        );

        forecastUrl.searchParams.set(
            "forecast_days", "2"
        );

        const forecast = await fetchJson(forecastUrl);

        // Tonight: 6 PM to 6 AM tomorrow

        const start = `${today}T18:00`;
        const end = `${tomorrow}T06:00`;

        const temperatures = forecast.hourly.time
            .map((time, index) => ({

                time,

                temperature:
                    forecast.hourly.temperature_2m[index]

            }))
            .filter((item) =>
                item.time >= start &&
                item.time <= end &&
                Number.isFinite(item.temperature)
            )
            .map((item) => item.temperature);

        if (temperatures.length !== 13) {

            throw new Error(
                "Incomplete overnight forecast"
            );

        }

        const minTemperature = Math.min(...temperatures);

        const weather = {

            city: cityKey,

            displayCity: place.name,

            latitude: place.latitude,

            longitude: place.longitude,

            temperature: minTemperature,

            forecastDate: today,

            forecastStart: start,

            forecastEnd: end,

            timezone: "Asia/Kolkata",

            source: "Open-Meteo",

            fetchedAt: new Date().toISOString()

        };

        // Save weather in DynamoDB

        await db.send(
            new PutCommand({

                TableName: TABLE_NAME,

                Item: weather

            })
        );

        return response(200, {

            success: true,

            cached: false,

            weather

        });

    } catch (error) {

        console.error(error);

        return response(502, {

            success: false,

            message: "Weather forecast is currently unavailable"

        });

    }

};