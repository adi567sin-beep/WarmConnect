export function calculatePriority(request, temperature) {

  const required = Number(request.quantity);

  const delivered = Number(request.fulfilledQuantity || 0);

  const remaining = Math.max(0, required - delivered);

  if (required <= 0 || remaining === 0) {
    return 0;
  }

  // Cold severity: 0 to 1

  const coldSeverity = Math.min(
    1,
    Math.max(0, (20 - temperature) / 20)
  );

  // Shortage ratio: 0 to 1

  const shortageRatio = remaining / required;

  // Urgency weight

  const urgencyWeights = {
    Low: 0.25,
    Medium: 0.5,
    High: 1
  };

  const urgency = urgencyWeights[request.urgency] ?? 0.5;

  // Final priority score

  const score =
    50 * coldSeverity +
    30 * shortageRatio +
    20 * urgency;

  return Math.min(100, Math.round(score));
}

export function getPriorityLevel(score) {

  if (score >= 65) {
    return "High";
  }

  if (score >= 35) {
    return "Medium";
  }

  return "Low";
}