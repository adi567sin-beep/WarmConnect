const {
    randomBytes,
    scrypt,
    timingSafeEqual,
    createHash
} = require("node:crypto");

const { promisify } = require("node:util");

const {
    GetCommand,
    PutCommand,
    DeleteCommand
} = require("@aws-sdk/lib-dynamodb");

const { db } = require("../config/database");
const { response } = require("../utils/response");

const TABLE = "WarmConnectUsers";

const scryptAsync = promisify(scrypt);

const validRoles = ["donor", "ngo", "volunteer"];

const sessionDuration = 8 * 60 * 60 * 1000;

function normalizeEmail(email) {

    return String(email || "").trim().toLowerCase();

}

async function hashPassword(password, salt) {

    const hash = await scryptAsync(
        password,
        salt,
        64,
        {
            N: 32768,
            r: 8,
            p: 3,
            maxmem: 64 * 1024 * 1024
        }
    );

    return hash.toString("hex");

}

function publicUser(user) {

    return {
        id: user.id,
        name: user.name,
        email: user.email,
        city: user.city,
        organization: user.organization,
        role: user.role
    };

}

function sessionKey(token) {

    return "SESSION#" + createHash("sha256")
        .update(token)
        .digest("hex");

}

function getToken(event) {

    const headers = event.headers || {};

    const authorization = Object.entries(headers)
        .find(([key]) => key.toLowerCase() === "authorization")?.[1];

    const match = /^Bearer ([a-f0-9]{64})$/i.exec(
        authorization || ""
    );

    return match?.[1] || null;

}

// Register a new user

async function register(body) {

    const name = String(body.name || "").trim();
    const email = normalizeEmail(body.email);
    const city = String(body.city || "").trim();
    const organization = String(body.organization || "").trim();
    const role = body.role;
    const password = body.password;

    if (
        !name ||
        !city ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        email.length > 254 ||
        !validRoles.includes(role) ||
        typeof password !== "string" ||
        password.length < 15 ||
        password.length > 128 ||
        (role === "ngo" && !organization)
    ) {

        return response(400, {

            success: false,

            message:
                "Enter valid account details and a password of 15 to 128 characters."

        });

    }

    const salt = randomBytes(16).toString("hex");

    const passwordHash = await hashPassword(
        password,
        salt
    );

    const user = {

        id: `USER#${email}`,

        entityType: "USER",

        name,

        email,

        city,

        organization:
            role === "ngo" ? organization : "",

        role,

        salt,

        passwordHash,

        createdAt: new Date().toISOString()

    };

    try {

        await db.send(new PutCommand({

            TableName: TABLE,

            Item: user,

            ConditionExpression:
                "attribute_not_exists(id)"

        }));

    } catch (error) {

        if (
            error.name === "ConditionalCheckFailedException"
        ) {

            return response(409, {

                success: false,

                message: "Unable to register this account."

            });

        }

        throw error;

    }

    return response(201, {

        success: true,

        message: "Registration successful",

        user: publicUser(user)

    });

}

// Authenticate user

async function login(body) {

    const email = normalizeEmail(body.email);

    const password = body.password;

    if (
        !email ||
        typeof password !== "string" ||
        password.length > 128
    ) {

        return response(401, {
            success: false,
            message: "Invalid email or password"
        });

    }

    const result = await db.send(new GetCommand({

        TableName: TABLE,

        Key: {
            id: `USER#${email}`
        },

        ConsistentRead: true

    }));

    const user = result.Item;

    const inputHash = await hashPassword(

        password,

        user?.salt || "00000000000000000000000000000000"

    );

    const expectedHash =
        user?.passwordHash || "0".repeat(128);

    const passwordMatches = timingSafeEqual(

        Buffer.from(inputHash, "hex"),

        Buffer.from(expectedHash, "hex")

    );

    if (
        !user ||
        user.entityType !== "USER" ||
        !passwordMatches
    ) {

        return response(401, {

            success: false,

            message: "Invalid email or password"

        });

    }

    const token = randomBytes(32).toString("hex");

    const expiresAt = Date.now() + sessionDuration;

    await db.send(new PutCommand({

        TableName: TABLE,

        Item: {

            id: sessionKey(token),

            entityType: "SESSION",

            userId: user.id,

            expiresAt,

            createdAt: new Date().toISOString()

        },

        ConditionExpression:
            "attribute_not_exists(id)"

    }));

    return response(200, {

        success: true,

        message: "Login successful",

        token,

        expiresAt: new Date(expiresAt).toISOString(),

        user: publicUser(user)

    });

}

// Validate session for protected APIs

async function authenticate(event) {

    const token = getToken(event);

    if (!token) return null;

    const result = await db.send(new GetCommand({

        TableName: TABLE,

        Key: {
            id: sessionKey(token)
        },

        ConsistentRead: true

    }));

    const session = result.Item;

    if (
        !session ||
        session.entityType !== "SESSION" ||
        session.expiresAt <= Date.now()
    ) {

        return null;

    }

    const userResult = await db.send(new GetCommand({

        TableName: TABLE,

        Key: {
            id: session.userId
        },

        ConsistentRead: true

    }));

    const user = userResult.Item;

    if (!user || user.entityType !== "USER") {

        return null;

    }

    return publicUser(user);

}

exports.authenticate = authenticate;

// Lambda entry point

exports.handler = async (event) => {

    try {

        const path = event.path;
        const method = event.httpMethod;

        let body = {};

        if (event.body) {

            try {

                body = JSON.parse(event.body);

            } catch {

                return response(400, {
                    success: false,
                    message: "Invalid JSON request"
                });

            }

            if (
                !body ||
                typeof body !== "object" ||
                Array.isArray(body)
            ) {

                return response(400, {
                    success: false,
                    message: "Invalid request"
                });

            }

        }

        if (
            path === "/auth/register" &&
            method === "POST"
        ) {

            return await register(body);

        }

        if (
            path === "/auth/login" &&
            method === "POST"
        ) {

            return await login(body);

        }

        if (
            path === "/auth/me" &&
            method === "GET"
        ) {

            const user = await authenticate(event);

            if (!user) {

                return response(401, {

                    success: false,

                    message: "Authentication required"

                });

            }

            return response(200, {

                success: true,

                user

            });

        }

        if (
            path === "/auth/logout" &&
            method === "POST"
        ) {

            const token = getToken(event);

            if (token) {

                await db.send(new DeleteCommand({

                    TableName: TABLE,

                    Key: {
                        id: sessionKey(token)
                    }

                }));

            }

            return response(200, {

                success: true,

                message: "Logged out successfully"

            });

        }

        return response(404, {

            success: false,

            message: "Endpoint not found"

        });

    } catch (error) {

        console.error(error.name);

        return response(500, {

            success: false,

            message:
                "Unable to process authentication request"

        });

    }

};