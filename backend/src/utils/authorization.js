const {
    authenticate
} = require("../handlers/auth");

const { response } = require("./response");

async function authorize(event, allowedRoles = []) {

    const user = await authenticate(event);

    if (!user) {

        return {

            user: null,

            error: response(401, {

                success: false,

                message: "Authentication required"

            })

        };

    }

    if (
        allowedRoles.length > 0 &&
        !allowedRoles.includes(user.role)
    ) {

        return {

            user: null,

            error: response(403, {

                success: false,

                message: "Permission denied"

            })

        };

    }

    return {

        user,

        error: null

    };

}

module.exports = { authorize };