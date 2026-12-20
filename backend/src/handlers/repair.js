const { timingSafeEqual } = require("node:crypto");
const {
    ScanCommand,
    TransactWriteCommand
} = require("@aws-sdk/lib-dynamodb");

const { db } = require("../config/database");

const { response } = require("../utils/response");
const {
    rematchRequests
} = require("./matching");
const TASKS_TABLE = "WarmConnectTasks";
const DONATIONS_TABLE = "WarmConnectDonations";
const REQUESTS_TABLE = "WarmConnectRequests";

async function getExpiredTasks(now) {

    const tasks = [];
    let lastKey;

    do {

        const result = await db.send(
            new ScanCommand({

                TableName: TASKS_TABLE,

                ConsistentRead: true,

                ExclusiveStartKey: lastKey,

                FilterExpression:
                    "((#status = :available OR #status = :assigned) AND (pickupBy <= :now OR neededBy <= :now)) OR #status = :expired",

                ExpressionAttributeNames: {
                    "#status": "status"
                },

                ExpressionAttributeValues: {

                    ":available": "Available",

                    ":assigned": "Assigned",

                    ":expired": "Expired",

                    ":now": now

                }

            })
        );

        tasks.push(...(result.Items || []));

        lastKey = result.LastEvaluatedKey;

    } while (lastKey);

    return tasks.filter(
        (task) => !task.isDemo
    );

}

async function releaseTask(task, now) {

    const quantity = Number(task.quantity);

    if (
        !Number.isInteger(quantity) ||
        quantity <= 0 ||
        !task.donationId ||
        !task.requestId
    ) {

        throw new Error("Invalid task allocation");

    }

    await db.send(
        new TransactWriteCommand({

            TransactItems: [

                // Mark volunteer task as expired

                {
                    Update: {

                        TableName: TASKS_TABLE,

                        Key: {
                            id: task.id
                        },

                        UpdateExpression:
                            "SET #status = :expired, expiredAt = :now, expiryReason = :reason",

                        ConditionExpression:
                            "(#status = :available OR #status = :assigned) AND (pickupBy <= :now OR neededBy <= :now) AND quantity = :quantity AND donationId = :donationId AND requestId = :requestId",

                        ExpressionAttributeNames: {
                            "#status": "status"
                        },

                        ExpressionAttributeValues: {

                            ":expired": "Expired",

                            ":available": "Available",

                            ":assigned": "Assigned",

                            ":now": now,

                            ":reason":
                                "Pickup or delivery deadline exceeded",

                            ":quantity": quantity,

                            ":donationId": task.donationId,

                            ":requestId": task.requestId

                        }

                    }
                },

                // Release donor inventory

                {
                    Update: {

                        TableName: DONATIONS_TABLE,

                        Key: {
                            id: task.donationId
                        },

                        UpdateExpression:
                            "SET reservedQuantity = reservedQuantity - :quantity",

                        ConditionExpression:
                            "attribute_exists(id) AND reservedQuantity >= :quantity",

                        ExpressionAttributeValues: {
                            ":quantity": quantity
                        }

                    }
                },

                // Release NGO request reservation

                {
                    Update: {

                        TableName: REQUESTS_TABLE,

                        Key: {
                            id: task.requestId
                        },

                        UpdateExpression:
                            "SET reservedQuantity = reservedQuantity - :quantity",

                        ConditionExpression:
                            "attribute_exists(id) AND reservedQuantity >= :quantity",

                        ExpressionAttributeValues: {
                            ":quantity": quantity
                        }

                    }
                }

            ]

        })
    );

}

function isAuthorizedRecovery(event) {

    const expected = process.env.RECOVERY_TOKEN || "";

    const authorization = Object.entries(event.headers || {})
        .find(([key]) => key.toLowerCase() === "authorization")?.[1];

    const provided = typeof authorization === "string"
        ? authorization.replace(/^Bearer /, "")
        : "";

    const validToken = /^[a-f0-9]{64}$/;

    if (
        !validToken.test(expected) ||
        !validToken.test(provided)
    ) {
        return false;
    }

    return timingSafeEqual(
        Buffer.from(expected, "hex"),
        Buffer.from(provided, "hex")
    );
}

exports.handler = async (event) => {

    try {

        if (event.httpMethod !== "POST") {

            return response(405, {

                success: false,

                message: "Method not allowed"

            });

        }

        if (!isAuthorizedRecovery(event)) {

            return response(401, {

                success: false,

                message: "Unauthorized recovery request"

            });

        }

        const now = new Date().toISOString();

        const recoveryTasks = await getExpiredTasks(now);

        const expiredTasks = recoveryTasks.filter(
            (task) => task.status !== "Expired"
        );

        const affectedRequestIds = new Set(

            recoveryTasks
                .filter((task) => task.status === "Expired")
                .map((task) => task.requestId)
                .filter(Boolean)

        );

        const recoveredTasks = [];
        const skippedTasks = [];

        let releasedQuantity = 0;

        for (const task of expiredTasks) {

            try {
                await releaseTask(task, now);

                affectedRequestIds.add(task.requestId);

                releasedQuantity += Number(task.quantity);

                recoveredTasks.push({

                    taskId: task.id,

                    requestId: task.requestId,

                    donationId: task.donationId,

                    quantity: task.quantity,

                    status: "Expired"

                });

            } catch (error) {

                console.error(
                    "Recovery failed:",
                    task.id,
                    error
                );

                skippedTasks.push({

                    taskId: task.id,

                    reason:
                        "Transaction failed; reservations were not released"

                });

            }

        }

        let replacementTasks = [];

        let rematchError = null;

        try {

            const result = await rematchRequests(
                [...affectedRequestIds]
            );

            replacementTasks = result.tasks;

        } catch (error) {

            console.error("Rematching failed:", error);

            rematchError =
                "Unable to generate replacement tasks. Recovery will retry on the next invocation.";

        }

        return response(200, {

            success:
                skippedTasks.length === 0 && !rematchError,

            checkedAt: now,

            expiredTasks: expiredTasks.length,

            recoveredTasks: recoveredTasks.length,

            releasedQuantity,

            replacementTasksCreated: replacementTasks.length,

            tasks: recoveredTasks,

            replacementTasks,

            skippedTasks,

            rematchError

        });

    } catch (error) {

        console.error(error);

        return response(500, {

            success: false,

            message: "Unable to recover expired tasks"

        });

    }

};