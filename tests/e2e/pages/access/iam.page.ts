// Access → IAM page object for resource-oriented documents and server-side
// plan/apply, effective-access, simulation, and reconciliation workflows.

import type { Locator, Page } from "@playwright/test";

export class IAMTabPage {
  static readonly LABEL = "IAM";
  static readonly MARKER = "Plan and apply";

  constructor(readonly page: Page) {}

  marker(): Locator {
    return this.page.getByRole("heading", { name: IAMTabPage.MARKER, exact: true });
  }

  readOnlyBadge(): Locator {
    return this.page.getByText("Read-only", { exact: true }).first();
  }

  reviewPlanButton(): Locator {
    return this.page.getByRole("button", { name: "Review plan", exact: true });
  }

  applyPlanButton(): Locator {
    return this.page.getByRole("button", { name: "Apply plan", exact: true });
  }

  inspectAccessButton(): Locator {
    return this.page.getByRole("button", { name: "Inspect access", exact: true });
  }
}
