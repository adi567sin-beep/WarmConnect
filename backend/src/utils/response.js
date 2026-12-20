function response(statusCode, data) {

    return {

        statusCode,

        headers: {

            "Content-Type": "application/json",

            "Access-Control-Allow-Origin":
                "http://localhost:5173",

            "Access-Control-Allow-Headers":
                "Content-Type,Authorization",

            "Access-Control-Allow-Methods":
                "GET,POST,PUT,PATCH,DELETE,OPTIONS"

        },

        body: JSON.stringify(data)

    };

}

module.exports = { response };