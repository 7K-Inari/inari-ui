import { Alert, Button } from "7k-design-system/react";

import { ApiError } from "@/api/client";

export function AdoptionErrorNotice({
  error,
  onRetry,
  onReset,
}: {
  error: Error;
  onRetry: () => void;
  onReset?: () => void;
}) {
  const forbidden = error instanceof ApiError && error.status === 403;
  return (
    <Alert variant={forbidden ? "warning" : "danger"} role="alert">
      <div className="space-y-3">
        <p>
          {forbidden ? "Analytics request forbidden" : "Failed to load analytics"}: {error.message}
        </p>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" size="sm" onClick={onRetry}>Retry</Button>
          {onReset && <Button variant="ghost" size="sm" onClick={onReset}>Reset to first page</Button>}
        </div>
      </div>
    </Alert>
  );
}
