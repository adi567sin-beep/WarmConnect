const {
    ScanCommand,
    UpdateCommand
} = require("@aws-sdk/lib-dynamodb");

const { db } = require("../config/database");

const { response } = require("../utils/response");

const TABLE_NAME = "WarmConnectTasks";

const { authorize } = require("../utils/authorization");

// Retrieve all real volunteer tasks

async function getTasks(user) {

    const tasks = [];
    let lastKey;

    do {

        const result = await db.send(
            new ScanCommand({

                TableName: TABLE_NAME,

                ExclusiveStartKey: lastKey

            })
        );

        for (const task of result.Items || []) {

            delete task.deliveryCode;
            delete task.deliveryCodeHash;
            delete task.codeAttempts;
            delete task.codeExpiresAt;

            tasks.push(task);

        }

        lastKey = result.LastEvaluatedKey;

    } while (lastKey);

    let visibleTasks = [];

    if (user.role === "volunteer") {

        visibleTasks = tasks.filter(

            (task) =>

                !task.isDemo &&

                (

                    (
                        task.status === "Available" &&
                        !task.volunteerId
                    ) ||

                    task.volunteerId === user.id

                )

        );

    } else if (user.role === "ngo") {

        const ownedRequestIds = new Set();

        let requestLastKey;

        do {

            const result = await db.send(

                new ScanCommand({

                    TableName: "WarmConnectRequests",

                    ExclusiveStartKey: requestLastKey

                })

            );

            for (const request of result.Items || []) {

                if (request.ownerId === user.id) {

                    ownedRequestIds.add(request.id);

                }

            }

            requestLastKey = result.LastEvaluatedKey;

        } while (requestLastKey);

        visibleTasks = tasks.filter(

            (task) =>

                !task.isDemo &&

                ownedRequestIds.has(task.requestId)

        );

    }

    return response(200, {

        success: true,

        tasks: visibleTasks

    });

}

// Update task status

async function updateTask(event, user) {

    const id = event.pathParameters?.id;

    if (!id) {

        return response(400, {
            success: false,
            message: "Task ID is required"
        });

    }

    let body;

    try {

        body = JSON.parse(event.body || "{}");

    } catch {

        return response(400, {
            success: false,
            message: "Invalid JSON request"
        });

    }

    const now = new Date().toISOString();

    let updateExpression;
    let conditionExpression;
    let values;

    switch (body?.action) {

        case "accept":

            updateExpression =
                "SET #status = :next, assignedAt = :now, volunteerId = :volunteer";

            conditionExpression =
                "#status = :previous AND pickupBy > :now AND attribute_not_exists(volunteerId)";

            values = {

                ":previous": "Available",

                ":next": "Assigned",

                ":now": now,

                ":volunteer": user.id

            };

            break;

        case "cancel":

            updateExpression =
                "SET #status = :next REMOVE assignedAt, volunteerId";

            conditionExpression =
                "#status = :previous AND pickupBy > :now AND volunteerId = :volunteer";

            values = {

                ":previous": "Assigned",

                ":next": "Available",

                ":now": now,

                ":volunteer": user.id

            };

            break;

        case "collect":

            updateExpression =
                "SET #status = :next, collectedAt = :now";

            conditionExpression =
                "#status = :previous AND availableFrom <= :now AND pickupBy > :now AND volunteerId = :volunteer";

            values = {

                ":previous": "Assigned",

                ":next": "Collected",

                ":now": now,

                ":volunteer": user.id

            };

            break;

        default:

            return response(400, {

                success: false,

                message: "Invalid task action"

            });

    }

    const result = await db.send(
    new UpdateCommand({

        TableName: TABLE_NAME,

        Key: { id },

        UpdateExpression: updateExpression,

        ConditionExpression: conditionExpression,

        ExpressionAttributeNames: {

            "#status": "status"

        },

        ExpressionAttributeValues: values,

        ReturnValues: "ALL_NEW"

    })
);

const task = result.Attributes;

    delete task.deliveryCode;
    delete task.deliveryCodeHash;
    delete task.codeAttempts;
delete task.codeExpiresAt;
    return response(200, {

        success: true,

        message: "Task updated successfully",

        task

    });

}

// Lambda entry point

exports.handler = async (event) => {

    try {

        switch (event.httpMethod) {

            case "GET": {

                const { user, error } = await authorize(
                    event,
                    ["volunteer", "ngo"]
                );

                if (error) return error;

                return await getTasks(user);

            }

            case "PATCH": {

                const { user, error } = await authorize(
                    event,
                    ["volunteer"]
                );

                if (error) return error;

                return await updateTask(event, user);

            }

            default:
                return response(405, {
                    success: false,
                    message: "Method not allowed"
                });

        }

    } catch (error) {

        console.error(error);

        if (
            error.name ===
            "ConditionalCheckFailedException"
        ) {

            return response(409, {

                success: false,

                message:
                    "Task is unavailable or the action is not permitted at this time"

            });

        }

        return response(500, {

            success: false,

            message: "Unable to process volunteer task"

        });

    }

};