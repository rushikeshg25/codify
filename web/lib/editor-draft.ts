export interface FileDraft {
  content: string;
  sentContent: string;
}
export type EditorDrafts = Record<string, FileDraft>;
export type DraftAction = {
  type: "loaded" | "edited" | "sent";
  file: string;
  content: string;
  previousContent?: string;
};

// Drafts stay attached to their file when selection or network state changes.
export function updateDrafts(
  state: EditorDrafts,
  action: DraftAction,
): EditorDrafts {
  const current = Object.hasOwn(state, action.file)
    ? state[action.file]
    : undefined;
  if (action.type === "loaded") {
    // Refresh only the unchanged snapshot that initiated this request.
    if (
      current &&
      (current.content !== current.sentContent ||
        current.content !== action.previousContent)
    )
      return state;
    return {
      ...state,
      [action.file]: { content: action.content, sentContent: action.content },
    };
  }
  if (!current) return state; // Loading files are read-only.
  return {
    ...state,
    [action.file]:
      action.type === "edited"
        ? { ...current, content: action.content }
        : { ...current, sentContent: action.content },
  };
}
export function pendingDrafts(drafts: EditorDrafts) {
  return Object.entries(drafts).filter(
    ([, draft]) => draft.content !== draft.sentContent,
  );
}
