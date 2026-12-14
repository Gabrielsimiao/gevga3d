import { describe, expect, it } from "vitest";
import { formatDateBR } from "@/features/gevga/utils/format";
import { getDeliveryInfo } from "@/features/gevga/utils/orders";

describe("Brazilian calendar date display", () => {
  it.each([
    "2026-12-13",
    "2026-12-13T23:58:49.63382+00:00",
    "2026-12-13T23:58:49.63382-03:00",
    "2026-12-13T00:00:00Z",
    "2026-12-13 23:58:49+00:00",
  ])("displays only the recorded day for %s", (value) => {
    expect(formatDateBR(value)).toBe("13/12/2026");
  });

  it("preserves the empty and unrecognized value fallbacks", () => {
    expect(formatDateBR("")).toBe("—");
    expect(formatDateBR("13/12/2026")).toBe("13/12/2026");
  });

  it("uses the same display for completed orders with timestamps", () => {
    expect(getDeliveryInfo({
      status: "Concluído", deliveryDate: "2026-12-13",
      completedDate: "2026-12-13T23:58:49.63382+00:00",
    }).label).toBe("Concluído em 13/12/2026");
  });
});