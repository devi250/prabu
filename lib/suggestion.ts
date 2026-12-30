export type SuggestedPriority = "Low" | "Medium" | "High";

function isPriority(value: unknown): value is SuggestedPriority {
  return value === "Low" || value === "Medium" || value === "High";
}

export function checkSuggestion(data: unknown): SuggestedPriority | null {
  if (data === null || data === undefined) {
    return null;
  }

  if (typeof data === "string") {
    const trimmed = data.trim();
    if (isPriority(trimmed)) {
      return trimmed;
    }
    if (trimmed.startsWith("{")) {
      try {
        return checkSuggestion(JSON.parse(trimmed));
      } catch {
        return null;
      }
    }
    return null;
  }

  if (typeof data !== "object") {
    return null;
  }

  const priority = (data as { priority?: unknown }).priority;
  return isPriority(priority) ? priority : null;
}
