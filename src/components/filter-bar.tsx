import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { Search, X } from "lucide-react";
import { Select, Button } from "7k-design-system/react";

export interface FilterBarTag {
  value: string;
  label: string;
  count?: number;
}

export interface FilterBarSelect {
  param: string;
  label: string;
  options: Array<{ value: string; label: string }>;
  allLabel?: string;
}

interface FilterBarProps {
  /** Set false for status-only toolbars where a search field would be inert. */
  search?: boolean;
  searchParam?: string;
  searchPlaceholder?: string;
  searchAriaLabel?: string;
  debounceMs?: number;
  /** Params deleted whenever any filter changes (e.g. "page"). */
  resetParams?: string[];
  tags?: { param: string; items: FilterBarTag[] };
  selects?: FilterBarSelect[];
  children?: React.ReactNode;
  className?: string;
}

export function FilterBar({
  search = true,
  searchParam = "q",
  searchPlaceholder = "Search…",
  searchAriaLabel,
  debounceMs = 0,
  resetParams = [],
  tags,
  selects = [],
  children,
  className,
}: FilterBarProps) {
  const [params, setParams] = useSearchParams();

  const resetParamsKey = resetParams.join(" ");
  const setParam = React.useCallback(
    (key: string, value: string | null) => {
      const next = new URLSearchParams(params);
      if (value === null || value === "" || value === "all") next.delete(key);
      else next.set(key, value);
      for (const p of resetParamsKey.split(" ")) if (p) next.delete(p);
      setParams(next, { replace: true });
    },
    [params, setParams, resetParamsKey],
  );

  // Debounced free-text search so typing doesn't fire a request per keystroke.
  const urlValue = params.get(searchParam) ?? "";
  const [draftState, setDraftState] = React.useState({ urlValue, value: urlValue });
  // Reset during render so revisiting an earlier URL cannot revive its draft.
  if (draftState.urlValue !== urlValue) {
    setDraftState({ urlValue, value: urlValue });
  }
  const draft = draftState.urlValue === urlValue ? draftState.value : urlValue;
  const setDraft = (value: string) => setDraftState({ urlValue, value });
  React.useEffect(() => {
    if (!debounceMs || draft === urlValue) return;
    const t = setTimeout(() => setParam(searchParam, draft), debounceMs);
    return () => clearTimeout(t);
  }, [draft, urlValue, debounceMs, searchParam, setParam]);

  const activeCount =
    (search && params.get(searchParam) ? 1 : 0) +
    (tags && params.get(tags.param) ? 1 : 0) +
    selects.filter((s) => params.get(s.param)).length;

  const clearAll = () => {
    const next = new URLSearchParams(params);
    next.delete(searchParam);
    if (tags) next.delete(tags.param);
    selects.forEach((s) => next.delete(s.param));
    setParams(next, { replace: true });
  };

  return (
    <div className={`filter-bar${className ? ` ${className}` : ""}`}>
      {tags && (
        <div className="tag-group" role="group" aria-label="Quick filters">
          {tags.items.map((t) => {
            const selected = params.get(tags.param);
            const active = t.value === "all" ? !selected || selected === "all" : selected === t.value;
            return (
              <button
                key={t.value}
                type="button"
                className={active ? "tag tag-outlined" : "tag"}
                aria-pressed={active}
                aria-label={t.label}
                onClick={() => setParam(tags.param, active ? null : t.value)}
              >
                {t.label}
                {t.count != null && <span className="chip">{t.count}</span>}
              </button>
            );
          })}
        </div>
      )}
      {search && (
        <div className="input-group filter-bar-search">
          <span className="input-addon">
            <Search size={16} aria-hidden="true" />
          </span>
          <input
            className="input"
            value={debounceMs ? draft : urlValue}
            onChange={(e) =>
              debounceMs ? setDraft(e.target.value) : setParam(searchParam, e.target.value)
            }
            placeholder={searchPlaceholder}
            aria-label={searchAriaLabel ?? searchPlaceholder}
          />
        </div>
      )}
      {selects.map((s) => (
        <div key={s.param} className="filter-bar-select">
          <Select
            value={params.get(s.param) ?? "all"}
            onChange={(e: React.ChangeEvent<HTMLSelectElement>) =>
              setParam(s.param, e.target.value)
            }
            aria-label={s.label}
          >
            <option value="all">{s.allLabel ?? s.label}</option>
            {s.options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </Select>
        </div>
      ))}
      {children}
      {activeCount > 0 && (
        <Button variant="ghost" size="sm" onClick={clearAll}>
          <X size={14} aria-hidden="true" /> Clear filters ({activeCount})
        </Button>
      )}
    </div>
  );
}
