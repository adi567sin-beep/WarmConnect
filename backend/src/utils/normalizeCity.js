function normalizeCity(value) {

    const city = String(value || "")
        .trim()
        .toLowerCase();

    const aliases = {

        bangalore: "bengaluru",

        bombay: "mumbai",

        madras: "chennai",

        calcutta: "kolkata"

    };

    return aliases[city] || city;

}

module.exports = { normalizeCity };