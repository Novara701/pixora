export const GENERATION_DRAFT_KEY = "pixora:generation-draft";
export const GENERATION_RETURN_KEY = "pixora:return-to-generation";
export const MAX_PROMPT_LENGTH = 2000;

export function saveGenerationDraft(prompt: string, mode: "image" | "video") {
  sessionStorage.setItem(GENERATION_DRAFT_KEY, JSON.stringify({ prompt, mode }));
}

export function readGenerationDraft(): { prompt: string; mode: "image" | "video" } | null {
  try {
    const draft = JSON.parse(sessionStorage.getItem(GENERATION_DRAFT_KEY) ?? "null");
    if (typeof draft?.prompt === "string" && (draft.mode === "image" || draft.mode === "video")) {
      return draft;
    }
  } catch {
    return null;
  }
  return null;
}

export function afterAuthentication() {
  const returnToGeneration = sessionStorage.getItem(GENERATION_RETURN_KEY);
  sessionStorage.removeItem(GENERATION_RETURN_KEY);
  return returnToGeneration ? "/generate" : "/dashboard";
}
