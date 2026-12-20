const { randomUUID } = require("node:crypto");
const { z } = require("zod");

const {
    ScanCommand,
    PutCommand
} = require("@aws-sdk/lib-dynamodb");

const { db } = require("../config/database");
const { response } = require("../utils/response");
const { authorize } = require("../utils/authorization");
const TABLE_NAME = "WarmConnectRequests";

const requestSchema = z.object({

    organization: z.string().trim().min(1).max(150),

    category: z.enum([
        "Blanket",
        "Jacket",
        "Sweater",
        "Gloves",
        "Socks",
        "Winter Cap"
    ]),

    quantity: z.number().int().positive(),

    urgency: z.enum([
        "Low",
        "Medium",
        "High"
    ]),

    city: z.string().trim().min(1).max(100),

    location: z.string().trim().min(1).max(250),

    neededBy: z.string().datetime(),

    description: z.string().trim().max(1000)
        .optional().default("")

});

// GET all NGO requests

async function getRequests(user) {

    const requests = [];
    let lastKey;

    do {

        const result = await db.send(
            new ScanCommand({

                TableName: TABLE_NAME,

                ExclusiveStartKey: lastKey

            })
        );

        requests.push(...(result.Items || []));

        lastKey = result.LastEvaluatedKey;

    } while (lastKey);

    return response(200, {

        success: true,

        requests: requests.filter(
            (request) => request.ownerId === user.id
        )

    });

}

// POST new NGO request

async function createRequest(event, user) {

    let body;

    try {

        body = JSON.parse(event.body || "{}");

    } catch {

        return response(400, {
            success: false,
            message: "Invalid JSON request"
        });

    }

    const validation = requestSchema.safeParse(body);

    if (!validation.success) {

        return response(400, {
            success: false,
            message: "Invalid request details"
        });

    }

    const data = validation.data;

    const deadline = new Date(data.neededBy);

    if (
        Number.isNaN(deadline.getTime()) ||
        deadline.getTime() <= Date.now()
    ) {

        return response(400, {
            success: false,
            message: "Delivery deadline must be in the future"
        });

    }

    const request = {

        id: randomUUID(),

        ...data,

        ownerId: user.id,

        organization: user.organization,

        neededBy: deadline.toISOString(),

        reservedQuantity: 0,

        fulfilledQuantity: 0,

        status: "Pending",

        createdAt: new Date().toISOString()

    };

    await db.send(
        new PutCommand({

            TableName: TABLE_NAME,

            Item: request,

            ConditionExpression: "attribute_not_exists(id)"

        })
    );

    return response(201, {

        success: true,

        message: "Request created successfully",

        request

    });

}

// Lambda handler

exports.handler = async (event) => {

    try {

        switch (event.httpMethod) {

            case "GET": {

                const { user, error } = await authorize(
                    event,
                    ["ngo"]
                );

                if (error) return error;

                return await getRequests(user);

            }

            case "POST": {

                const { user, error } = await authorize(
                    event,
                    ["ngo"]
                );

                if (error) return error;

                return await createRequest(event, user);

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