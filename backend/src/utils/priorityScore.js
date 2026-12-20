function calculatePriority(request, temperature) {

    const required = Number(request.quantity);

    const delivered = Number(
        request.fulfilledQuantity || 0
    );

    const remaining = Math.max(
        0,
        required - delivered
    );

    if (required <= 0 || remaining === 0) {
        return 0;
    }

    const coldSeverity = Math.min(
        1,
        Math.max(0, (20 - temperature) / 20)
    );

    const shortageRatio = remaining / required;

    const urgencyWeights = {
        Low: 0.25,
        Medium: 0.5,
        High: 1
    };

    const urgency =
        urgencyWeights[request.urgency] ?? 0.5;

    const score =
        50 * coldSeverity +
        30 * shortageRatio +
        20 * urgency;

    return Math.min(100, Math.round(score));

}

module.exports = { calculatePriority };