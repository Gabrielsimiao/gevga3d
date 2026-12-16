import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";

const supabaseMock = vi.hoisted(() => ({
  getUser: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getUser: supabaseMock.getUser },
    rpc: supabaseMock.rpc,
  },
}));

import {
  clearPanelSessionCache,
  getVerifiedPanelUserId,
} from "@/features/gevga/utils/panel-session";

describe("panel session verification cache", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-16T12:00:00Z"));
    clearPanelSessionCache();
    supabaseMock.getUser.mockReset().mockResolvedValue({
      data: { user: { id: "owner-id" } },
      error: null,
    });
    supabaseMock.rpc.mockReset().mockResolvedValue({ data: true, error: null });
  });

  afterEach(() => {
    clearPanelSessionCache();
    vi.useRealTimers();
  });

  it("reuses a verified session for sixty seconds without repeating network calls", async () => {
    await expect(getVerifiedPanelUserId()).resolves.toBe("owner-id");
    vi.advanceTimersByTime(59_999);
    await expect(getVerifiedPanelUserId()).resolves.toBe("owner-id");

    expect(supabaseMock.getUser).toHaveBeenCalledTimes(1);
    expect(supabaseMock.rpc).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(1);
    await expect(getVerifiedPanelUserId()).resolves.toBe("owner-id");
    expect(supabaseMock.getUser).toHaveBeenCalledTimes(2);
    expect(supabaseMock.rpc).toHaveBeenCalledTimes(2);
  });

  it("deduplicates simultaneous first verifications", async () => {
    const results = await Promise.all([getVerifiedPanelUserId(), getVerifiedPanelUserId()]);

    expect(results).toEqual(["owner-id", "owner-id"]);
    expect(supabaseMock.getUser).toHaveBeenCalledTimes(1);
    expect(supabaseMock.rpc).toHaveBeenCalledTimes(1);
  });

  it("does not cache a rejected panel session", async () => {
    supabaseMock.rpc.mockResolvedValueOnce({ data: false, error: null });
    await expect(getVerifiedPanelUserId()).resolves.toBeNull();
    await expect(getVerifiedPanelUserId()).resolves.toBe("owner-id");

    expect(supabaseMock.getUser).toHaveBeenCalledTimes(2);
    expect(supabaseMock.rpc).toHaveBeenCalledTimes(2);
  });

  it("rechecks access immediately after the cache is cleared", async () => {
    await expect(getVerifiedPanelUserId()).resolves.toBe("owner-id");
    clearPanelSessionCache();
    await expect(getVerifiedPanelUserId()).resolves.toBe("owner-id");

    expect(supabaseMock.getUser).toHaveBeenCalledTimes(2);
    expect(supabaseMock.rpc).toHaveBeenCalledTimes(2);
  });

  it("discards an in-flight verification when the session is cleared", async () => {
    let finishUser: ((value: { data: { user: { id: string } }; error: null }) => void) | undefined;
    supabaseMock.getUser.mockReturnValueOnce(new Promise((resolve) => {
      finishUser = resolve;
    }));

    const staleVerification = getVerifiedPanelUserId();
    clearPanelSessionCache();
    const currentVerification = getVerifiedPanelUserId();
    finishUser?.({ data: { user: { id: "owner-id" } }, error: null });

    await expect(staleVerification).resolves.toBeNull();
    await expect(currentVerification).resolves.toBe("owner-id");
    await expect(getVerifiedPanelUserId()).resolves.toBe("owner-id");
    expect(supabaseMock.getUser).toHaveBeenCalledTimes(2);
    expect(supabaseMock.rpc).toHaveBeenCalledTimes(1);
  });
});
