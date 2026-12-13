import { describe, expect, it } from "vitest";
import { cn } from "@/lib/utils";

describe("Phase 1 foundation utilities", () => {
  it("merges Tailwind classes deterministically", () => {
    expect(cn("px-4 py-2", "px-6")).toBe("py-2 px-6");
  });
});
