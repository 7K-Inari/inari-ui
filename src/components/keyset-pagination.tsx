import { Button } from "7k-design-system/react";

import type { KeysetPagination } from "@/lib/use-keyset-pagination";

export function KeysetPaginationControls({
  pagination,
  nextCursor,
}: {
  pagination: KeysetPagination;
  nextCursor: string | null;
}) {
  if (pagination.page === 0 && !nextCursor && !pagination.error) return null;
  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-between gap-3 text-sm u-muted">
      <span>Page {pagination.page + 1}</span>
      <div className="flex flex-wrap gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={pagination.page === 0}
          onClick={pagination.previousPage}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={!nextCursor}
          onClick={() => pagination.nextPage(nextCursor)}
        >
          Next
        </Button>
      </div>
    </nav>
  );
}
