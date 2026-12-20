const { randomUUID } = require("node:crypto");

process.env.DYNAMODB_ENDPOINT = "http://127.0.0.1:8000";

const { db } = require("./src/config/database");

const {
    PutCommand,
    GetCommand
} = require("@aws-sdk/lib-dynamodb");

async function testRecovery() {

    const oldDonationId = randomUUID();
    const newDonationId = randomUUID();
    const requestId = randomUUID();
    const taskId = randomUUID();

    const category = `RecoveryTest-${taskId}`;

    const now = Date.now();

    const past = new Date(
        now - 60 * 60 * 1000
    ).toISOString();

    const soon = new Date(
        now + 4 * 60 * 60 * 1000
    ).toISOString();

    const future = new Date(
        now + 6 * 60 * 60 * 1000
    ).toISOString();

    const current = new Date(now).toISOString();

    // Original donation with expired pickup

    await db.send(new PutCommand({

        TableName: "WarmConnectDonations",

        Item: {
            id: oldDonationId,
            category,
            quantity: 5,
            condition: "New",
            city: "Bengaluru",
            location: "Hebbal",
            reservedQuantity: 5,
            deliveredQuantity: 0,
            availableFrom: past,
            pickupBy: past,
            status: "Pending",
            createdAt: past
        }

    }));

    // Alternative available donation

    await db.send(new PutCommand({

        TableName: "WarmConnectDonations",

        Item: {
            id: newDonationId,
            category,
            quantity: 5,
            condition: "New",
            city: "Bengaluru",
            location: "Yelahanka",
            reservedQuantity: 0,
            deliveredQuantity: 0,
            availableFrom: current,
            pickupBy: soon,
            status: "Pending",
            createdAt: current
        }

    }));

    // NGO request

    await db.send(new PutCommand({

        TableName: "WarmConnectRequests",

        Item: {
            id: requestId,
            organization: "Recovery Test Shelter",
            category,
            quantity: 5,
            urgency: "High",
            city: "Bengaluru",
            location: "Yelahanka",
            fulfilledQuantity: 0,
            reservedQuantity: 5,
            neededBy: future,
            status: "Pending",
            createdAt: past
        }

    }));

    // Expired volunteer task

    await db.send(new PutCommand({

        TableName: "WarmConnectTasks",

        Item: {
            id: taskId,
            donationId: oldDonationId,
            requestId,
            organization: "Recovery Test Shelter",
            category,
            quantity: 5,
            city: "Bengaluru",
            pickupLocation: "Hebbal",
            deliveryLocation: "Yelahanka",
            availableFrom: past,
            pickupBy: past,
            neededBy: future,
            status: "Assigned",
            priorityScore: 70,
            verified: false,
            isDemo: false,
            createdAt: past
        }

    }));

    console.log("Test records created.");

    // Trigger recovery

    const response = await fetch(
        "http://127.0.0.1:3000/repair",
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: "{}"
        }
    );

    const result = await response.json();

    console.log("Recovery result:");

    console.log(JSON.stringify(result, null, 2));

    // Verify original task

    const originalTask = await db.send(
        new GetCommand({
            TableName: "WarmConnectTasks",
            Key: { id: taskId },
            ConsistentRead: true
        })
    );

    const oldDonation = await db.send(
        new GetCommand({
            TableName: "WarmConnectDonations",
            Key: { id: oldDonationId },
            ConsistentRead: true
        })
    );

    const newDonation = await db.send(
        new GetCommand({
            TableName: "WarmConnectDonations",
            Key: { id: newDonationId },
            ConsistentRead: true
        })
    );

    console.log("\nVerification Results:");

    console.log(
        "Original task status:",
        originalTask.Item.status
    );

    console.log(
        "Original donor reserved:",
        oldDonation.Item.reservedQuantity
    );

    console.log(
        "Replacement donor reserved:",
        newDonation.Item.reservedQuantity
    );

}

testRecovery().catch(console.error);