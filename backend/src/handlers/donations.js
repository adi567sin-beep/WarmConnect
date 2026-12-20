const { randomUUID } = require("node:crypto");
const { z } = require("zod");

const {
    ScanCommand,
    PutCommand
} = require("@aws-sdk/lib-dynamodb");

const { db } = require("../config/database");
const { response } = require("../utils/response");
const { authorize } = require("../utils/authorization");
const TABLE_NAME = "WarmConnectDonations";

// Donation input validation

const donationSchema = z.object({

    category: z.enum([
        "Blanket",
        "Jacket",
        "Sweater",
        "Gloves",
        "Socks",
        "Winter Cap"
    ]),

    quantity: z.number().int().positive(),

    condition: z.enum([
        "New",
        "Like New",
        "Good"
    ]),

    city: z.string().trim().min(1).max(100),

    location: z.string().trim().min(1).max(250),

    availableFrom: z.string().datetime(),

    pickupBy: z.string().datetime(),

    description: z.string().trim().max(1000)
        .optional().default("")

});

// GET all donations

async function getDonations(user) {

    const donations = [];

    let lastKey;

    do {

        const result = await db.send(
            new ScanCommand({
                TableName: TABLE_NAME,
                ExclusiveStartKey: lastKey
            })
        );

        donations.push(...(result.Items || []));

        lastKey = result.LastEvaluatedKey;

    } while (lastKey);

    return response(200, {
        success: true,
        donations: donations.filter(
            (donation) => donation.ownerId === user.id
        )

    });

}

// POST new donation

async function createDonation(event, user) {

    let body;

    try {

        body = JSON.parse(event.body || "{}");

    } catch {

        return response(400, {
            success: false,
            message: "Invalid JSON request"
        });

    }

    const validation = donationSchema.safeParse(body);

    if (!validation.success) {

        return response(400, {
            success: false,
            message: "Invalid donation details"
        });

    }

    const data = validation.data;

    const availableFrom = new Date(data.availableFrom);

    const pickupBy = new Date(data.pickupBy);

    if (
        Number.isNaN(availableFrom.getTime()) ||
        Number.isNaN(pickupBy.getTime()) ||
        pickupBy <= availableFrom ||
        pickupBy.getTime() <= Date.now()
    ) {

        return response(400, {
            success: false,
            message: "Invalid pickup availability window"
        });

    }

    const donation = {

        id: randomUUID(),

        ...data,

        ownerId: user.id,

        availableFrom: availableFrom.toISOString(),

        pickupBy: pickupBy.toISOString(),

        reservedQuantity: 0,

        deliveredQuantity: 0,

        status: "Pending",

        createdAt: new Date().toISOString()

    };

    await db.send(
        new PutCommand({

            TableName: TABLE_NAME,

            Item: donation,

            ConditionExpression: "attribute_not_exists(id)"

        })
    );

    return response(201, {

        success: true,

        message: "Donation created successfully",

        donation

    });

}

// Lambda entry point

exports.handler = async (event) => {

    try {

        switch (event.httpMethod) {

            case "GET": {

                const { user, error } = await authorize(
                    event,
                    ["donor"]
                );

                if (error) return error;

                return await getDonations(user);

            }

            case "POST": {

                const { user, error } = await authorize(
                    event,
                    ["donor"]
                );

                if (error) return error;

                return await createDonation(event, user);

            }

            default:
                return response(405, {
                    success: false,
                    message: "Method not allowed"
                });

        }

    } catch (error) {

        console.error(error);

        return response(500, {
            success: false,
            message: "Internal server error"
        });

    }

};