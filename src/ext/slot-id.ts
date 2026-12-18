import type { SlotBinding } from "@/ext/registry";

export function slotId(binding: SlotBinding): string {
  return `${binding.extensionName}:${binding.slot.name}`;
}
