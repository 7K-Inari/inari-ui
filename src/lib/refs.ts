import type * as React from "react";

// Assign both callback and object refs from a composed callback ref. Keeping
// this framework primitive outside component render logic avoids prop mutation
// analysis false positives while preserving the consumer's original ref.
export function assignRef<T>(ref: React.Ref<T> | undefined, value: T | null) {
  if (typeof ref === "function") ref(value);
  else if (ref) (ref as React.MutableRefObject<T | null>).current = value;
}
