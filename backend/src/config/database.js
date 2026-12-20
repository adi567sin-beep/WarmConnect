const { DynamoDBClient } = require("@aws-sdk/client-dynamodb");

const {
    DynamoDBDocumentClient
} = require("@aws-sdk/lib-dynamodb");

const endpoint = process.env.DYNAMODB_ENDPOINT;

const client = new DynamoDBClient({
    region: process.env.AWS_REGION || "ap-south-1",

    ...(endpoint && {
        endpoint,
        credentials: {
            accessKeyId: "local",
            secretAccessKey: "local"
        }
    })
});

const db = DynamoDBDocumentClient.from(client);

module.exports = { db };