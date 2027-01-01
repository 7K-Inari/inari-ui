import * as React from "react";

export interface KeysetPagination {
  cursor: string | undefined;
  page: number;
  error: string | null;
  nextPage: (nextCursor: string | null | undefined) => void;
  previousPage: () => void;
  reset: () => void;
}

interface CursorState {
  key: string;
  history: Array<string | undefined>;
  page: number;
  error: string | null;
}

function initialState(key: string): CursorState {
  return { key, history: [undefined], page: 0, error: null };
}

export function useKeysetPagination(resetKey: string): KeysetPagination {
  const [state, setState] = React.useState<CursorState>(() => initialState(resetKey));
  // Reset synchronously during render so no request can use a cursor under a
  // changed org/window/filter identity.
  if (state.key !== resetKey) setState(initialState(resetKey));

  const reset = React.useCallback(() => setState(initialState(resetKey)), [resetKey]);
  const nextPage = React.useCallback((nextCursor: string | null | undefined) => {
    if (!nextCursor) return;
    setState((current) => {
      if (current.history[current.page + 1] === nextCursor) {
        return { ...current, page: current.page + 1, error: null };
      }
      const history = current.history.slice(0, current.page + 1);
      if (history.includes(nextCursor)) {
        return {
          ...current,
          error: "The server returned a repeated pagination cursor. Reset to the first page.",
        };
      }
      history.push(nextCursor);
      return { ...current, history, page: current.page + 1, error: null };
    });
  }, []);
  const previousPage = React.useCallback(() => {
    setState((current) => ({
      ...current,
      page: Math.max(0, current.page - 1),
      error: null,
    }));
  }, []);

  return {
    cursor: state.history[state.page],
    page: state.page,
    error: state.error,
    nextPage,
    previousPage,
    reset,
  };
}
