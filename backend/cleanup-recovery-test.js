process.env.DYNAMODB_ENDPOINT = "http://127.0.0.1:8000";

const { db } = require("./src/config/database");

const {
    TransactWriteCommand
} = require("@aws-sdk/lib-dynamodb");

const category =
    "RecoveryTest-c0588100-debb-43d4-a4ac-49f61f3258e0";

const records = [

    ["WarmConnectTasks",
        "c0588100-debb-43d4-a4ac-49f61f3258e0"],

    ["WarmConnectTasks",
        "fb93c636-aef6-4d94-a2ab-6d581e714319"],

    ["WarmConnectDonations",
        "188cb419-a0ea-4f91-b244-93157fd495c7"],

    ["WarmConnectDonations",
        "4fd8f99f-4db8-40e2-be88-be35776752f6"],

    ["WarmConnectRequests",
        "bf249d3e-e33c-4cc6-a5c4-698b05888f3d"]

];

async function cleanup() {

    await db.send(new TransactWriteCommand({

        TransactItems: records.map(([table, id]) => ({

            Delete: {

                TableName: table,

                Key: { id },

                ConditionExpression: "#category = :test",

                ExpressionAttributeNames: {
                    "#category": "category"
                },

                ExpressionAttributeValues: {
                    ":test": category
                }

            }

        }))

    }));

    console.log("All 5 recovery test records removed.");

}

cleanup().catch(error => {

    console.error(error);

    process.exitCode = 1;

});