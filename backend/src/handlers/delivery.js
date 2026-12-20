const {
    randomInt,
    createHash
} = require("node:crypto");

const {
    GetCommand,
    UpdateCommand,
    TransactWriteCommand
} = require("@aws-sdk/lib-dynamodb");

const { db } = require("../config/database");
const { response } = require("../utils/response");
const { authorize } = require("../utils/authorization");

const TASKS_TABLE = "WarmConnectTasks";
const DONATIONS_TABLE = "WarmConnectDonations";
const REQUESTS_TABLE = "WarmConnectRequests";

// Hash verification code

function hashCode(taskId, code) {

    return createHash("sha256")
        .update(`${taskId}:${code}`)
        .digest("hex");

}

// Retrieve a record

async function getRecord(tableName, id) {

    const result = await db.send(
        new GetCommand({
            TableName: tableName,
            Key: { id },
            ConsistentRead: true
        })
    );

    return result.Item;

}

// Generate shelter verification code

async function issueCode(task) {

    if (
        task.status !== "Collected" ||
        !task.volunteerId
    ) {

        return response(409, {
            success: false,
            message: "Task must be collected by an assigned volunteer first"
        });

    }

    const code = String(
        randomInt(0, 10000)
    ).padStart(4, "0");

    const expiresAt = new Date(
        Date.now() + 15 * 60 * 1000
    ).toISOString();

    await db.send(
        new UpdateCommand({

            TableName: TASKS_TABLE,

            Key: { id: task.id },

            UpdateExpression:
                "SET deliveryCodeHash = :hash, codeExpiresAt = :expiry, codeAttempts = :zero",

            ConditionExpression:
                "#status = :collected AND volunteerId = :volunteer",

            ExpressionAttributeNames: {
                "#status": "status"
            },

            ExpressionAttributeValues: {

                ":hash": hashCode(task.id, code),

                ":expiry": expiresAt,

                ":zero": 0,

                ":collected": "Collected",

                ":volunteer": task.volunteerId

            }

        })
    );

    return response(200, {

        success: true,

        code,

        expiresAt

    });

}

// Verify delivery code

async function verifyDelivery(task, code, volunteerId) {

    // Verify volunteer ownership

    if (task.volunteerId !== volunteerId) {

        return response(403, {

            success: false,

            message:
                "Only the assigned volunteer can verify this delivery"

        });

    }

    // Validate code format

    if (
        typeof code !== "string" ||
        !/^\d{4}$/.test(code)
    ) {

        return response(400, {

            success: false,

            message: "Enter a valid four-digit code"

        });

    }

    if (task.status !== "Collected") {

        return response(409, {

            success: false,

            message:
                "Task is not awaiting delivery verification"

        });

    }

    const now = new Date().toISOString();

    // Check code expiry

    if (
        !task.deliveryCodeHash ||
        !task.codeExpiresAt ||
        task.codeExpiresAt <= now
    ) {

        return response(400, {

            success: false,

            message: "Delivery code is missing or expired"

        });

    }

    // Check attempt limit

    if (task.codeAttempts >= 5) {

        return response(429, {

            success: false,

            message:
                "Attempt limit reached. Request a new code."

        });

    }

    const submittedHash = hashCode(
        task.id,
        code
    );

    // Record incorrect attempts

    if (submittedHash !== task.deliveryCodeHash) {

        await db.send(
            new UpdateCommand({

                TableName: TASKS_TABLE,

                Key: { id: task.id },

                UpdateExpression:
                    "SET codeAttempts = codeAttempts + :one",

                ConditionExpression:
                    "#status = :collected AND deliveryCodeHash = :hash AND codeAttempts < :max AND codeExpiresAt > :now AND volunteerId = :volunteer",

                ExpressionAttributeNames: {
                    "#status": "status"
                },

                ExpressionAttributeValues: {

                    ":one": 1,

                    ":collected": "Collected",

                    ":hash": task.deliveryCodeHash,

                    ":max": 5,

                    ":now": now,

                    ":volunteer": volunteerId

                }

            })
        );

        return response(400, {

            success: false,

            message:
                "Incorrect delivery verification code"

        });

    }

    // Retrieve related donation and request

    const [donation, request] = await Promise.all([

        getRecord(
            DONATIONS_TABLE,
            task.donationId
        ),

        getRecord(
            REQUESTS_TABLE,
            task.requestId
        )

    ]);

    if (!donation || !request) {

        return response(409, {

            success: false,

            message:
                "Related donation or request is missing"

        });

    }

    const quantity = task.quantity;

    if (
        !Number.isInteger(quantity) ||
        quantity <= 0
    ) {

        return response(409, {

            success: false,

            message: "Invalid task quantity"

        });

    }

    const newDelivered =
        donation.deliveredQuantity + quantity;

    const newFulfilled =
        request.fulfilledQuantity + quantity;

    // Validate inventory consistency

    if (

        donation.reservedQuantity < quantity ||

        request.reservedQuantity < quantity ||

        newDelivered > donation.quantity ||

        newFulfilled > request.quantity

    ) {

        return response(409, {

            success: false,

            message:
                "Inventory quantities are inconsistent"

        });

    }

    const onTime =
        Date.parse(now) <= Date.parse(task.neededBy);

    // Confirm all updates atomically

    await db.send(
        new TransactWriteCommand({

            TransactItems: [

                // 1. Update volunteer task

                {
                    Update: {

                        TableName: TASKS_TABLE,

                        Key: { id: task.id },

                        UpdateExpression:
                            "SET #status = :delivered, verified = :yes, deliveredAt = :now, onTime = :onTime REMOVE deliveryCodeHash, codeExpiresAt, codeAttempts",

                        ConditionExpression:
                            "#status = :collected AND deliveryCodeHash = :hash AND codeExpiresAt > :now AND codeAttempts < :max AND volunteerId = :volunteer",

                        ExpressionAttributeNames: {

                            "#status": "status"

                        },

                        ExpressionAttributeValues: {

                            ":delivered": "Delivered",

                            ":collected": "Collected",

                            ":yes": true,

                            ":now": now,

                            ":onTime": onTime,

                            ":hash": submittedHash,

                            ":max": 5,

                            ":volunteer": volunteerId

                        }

                    }
                },

                // 2. Update donation inventory

                {
                    Update: {

                        TableName: DONATIONS_TABLE,

                        Key: { id: donation.id },

                        UpdateExpression:
                            "SET reservedQuantity = :newReserved, deliveredQuantity = :newDelivered, #status = :status",

                        ConditionExpression:
                            "reservedQuantity = :oldReserved AND deliveredQuantity = :oldDelivered AND #qty = :total",

                        ExpressionAttributeNames: {

                            "#status": "status",

                            "#qty": "quantity"

                        },

                        ExpressionAttributeValues: {

                            ":newReserved":
                                donation.reservedQuantity -
                                quantity,

                            ":newDelivered":
                                newDelivered,

                            ":oldReserved":
                                donation.reservedQuantity,

                            ":oldDelivered":
                                donation.deliveredQuantity,

                            ":total":
                                donation.quantity,

                            ":status":
                                newDelivered === donation.quantity
                                    ? "Delivered"
                                    : "Pending"

                        }

                    }
                },

                // 3. Update NGO request fulfillment

                {
                    Update: {

                        TableName: REQUESTS_TABLE,

                        Key: { id: request.id },

                        UpdateExpression:
                            "SET reservedQuantity = :newReserved, fulfilledQuantity = :newFulfilled, #status = :status",

                        ConditionExpression:
                            "reservedQuantity = :oldReserved AND fulfilledQuantity = :oldFulfilled AND #qty = :total",

                        ExpressionAttributeNames: {

                            "#status": "status",

                            "#qty": "quantity"

                        },

                        ExpressionAttributeValues: {

                            ":newReserved":
                                request.reservedQuantity -
                                quantity,

                            ":newFulfilled":
                                newFulfilled,

                            ":oldReserved":
                                request.reservedQuantity,

                            ":oldFulfilled":
                                request.fulfilledQuantity,

                            ":total":
                                request.quantity,

                            ":status":
                                newFulfilled === request.quantity
                                    ? "Fulfilled"
                                    : "Pending"

                        }

                    }
                }

            ]

        })
    );

    // Remove sensitive verification information

    const updatedTask = {

        ...task,

        status: "Delivered",

        verified: true,

        deliveredAt: now,

        onTime

    };

    delete updatedTask.deliveryCode;
    delete updatedTask.deliveryCodeHash;
    delete updatedTask.codeAttempts;
    delete updatedTask.codeExpiresAt;

    return response(200, {

        success: true,

        message: "Delivery verified successfully",

        task: updatedTask

    });

}

// Lambda entry point

exports.handler = async (event) => {

    try {

        const path = event.path || "";

        const isCodeRequest =
            path.endsWith("/code");

        const isVerification =
            path.endsWith("/verify");

        // Validate request method and endpoint

        if (
            event.httpMethod !== "POST" ||
            (!isCodeRequest && !isVerification)
        ) {

            return response(405, {

                success: false,

                message: "Invalid delivery operation"

            });

        }

        // Verify authenticated user role

        const { user, error } = await authorize(

            event,

            isCodeRequest
                ? ["ngo"]
                : ["volunteer"]

        );

        if (error) return error;

        const id = event.pathParameters?.id;

        if (!id) {

            return response(400, {

                success: false,

                message: "Task ID required"

            });

        }

        const task = await getRecord(

            TASKS_TABLE,

            id

        );

        if (!task) {

            return response(404, {

                success: false,

                message: "Task not found"

            });

        }

        // NGO generates verification code

        if (isCodeRequest) {

            const request = await getRecord(

                REQUESTS_TABLE,

                task.requestId

            );

            // Only request owner can generate code

            if (
                !request ||
                request.ownerId !== user.id
            ) {

                return response(403, {

                    success: false,

                    message:
                        "Only the responsible NGO can generate this delivery code"

                });

            }

            return await issueCode(task);

        }

        // Volunteer verifies delivery

        if (isVerification) {

            if (task.volunteerId !== user.id) {

                return response(403, {

                    success: false,

                    message:
                        "Only the assigned volunteer can verify this delivery"

                });

            }

            let body;

            try {

                body = JSON.parse(
                    event.body || "{}"
                );

            } catch {

                return response(400, {

                    success: false,

                    message: "Invalid JSON request"

                });

            }

            return await verifyDelivery(

                task,

                body?.code,

                user.id

            );

        }

        return response(404, {

            success: false,

            message: "Invalid delivery endpoint"

        });

    } catch (error) {

        console.error(error);

        if (

            error.name ===
                "TransactionCanceledException" ||

            error.name ===
                "ConditionalCheckFailedException"

        ) {

            return response(409, {

                success: false,

                message:
                    "Delivery state changed. Refresh and try again."

            });

        }

        return response(500, {

            success: false,

            message: "Delivery verification failed"

        });

    }

};