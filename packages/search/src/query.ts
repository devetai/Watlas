/** What a query is before anything reads it. It stands apart from the engine: a page that only reads its address does not need that. */
export const tidyQuery = (query: string | null) => (query ?? "").trim().slice(0, 200);
