import { describe, expect, it } from "vitest";
import { analyzeTransaction, screenshotPromptYear } from "../src/analyze";

describe("screenshot year hint", () => {
  it("uses the calendar year of the given date", () => {
    expect(screenshotPromptYear(new Date(2027, 0, 1))).toBe(2027);
    expect(screenshotPromptYear(new Date(2026, 11, 31))).toBe(2026);
  });

  it("tells Claude to use the current year when a screenshot date has no year", async () => {
    let prompt = "";
    const now = new Date(2027, 0, 1, 12, 0, 0);
    const result = await analyzeTransaction(
      new Request("https://budget.example/api/analyze-transaction", {
        method: "POST",
        body: JSON.stringify({ imageData: "abc", mimeType: "image/png" }),
      }),
      "secret-key",
      async (_input, init) => {
        const sent = JSON.parse(String(init?.body)) as {
          messages: Array<{ content: Array<{ text?: string }> }>;
        };
        prompt = sent.messages[0]?.content[1]?.text ?? "";
        return new Response(JSON.stringify({ content: [{ text: "[]" }] }), {
          status: 200,
          headers: { "content-type": "application/json" },
        });
      },
      now,
    );

    expect(result.status).toBe(200);
    expect(prompt).toContain("ALWAYS use 2027 as the year");
    expect(prompt).toContain("use 2027 as the year");
    expect(prompt).not.toContain("ALWAYS use 2026");
  });
});
