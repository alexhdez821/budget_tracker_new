import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

type MonthRangeHelpers = {
  collectLedgerDates: (ledgers: Array<Array<{ date?: string } | null> | null>) => string[];
  buildMonthKeys: (options?: {
    now?: Date;
    dates?: string[];
    baselineYear?: number;
  }) => string[];
  monthKeyFromParts: (year: number, monthIndex: number) => string;
};

const html = readFileSync("web/index.html", "utf8");
const block = html.match(/\/\* month-range:start \*\/([\s\S]*?)\/\* month-range:end \*\//);
if (!block) throw new Error("month range helpers missing from web/index.html");

const helpers = new Function(
  `${block[1]}\nreturn { collectLedgerDates, buildMonthKeys, monthKeyFromParts };`,
)() as MonthRangeHelpers;

describe("monthly budget month list", () => {
  it("keeps every 2026 month and adds 2027 when the current year is still 2026", () => {
    const keys = helpers.buildMonthKeys({ now: new Date(2026, 11, 31, 19, 34, 0) });
    expect(keys[0]).toBe("2026-01");
    expect(keys).toContain("2026-12");
    expect(keys).toContain("2027-01");
    expect(keys.at(-1)).toBe("2027-12");
    expect(keys).toHaveLength(24);
  });

  it("keeps 2026 months after the calendar rolls into 2027", () => {
    const keys = helpers.buildMonthKeys({ now: new Date(2027, 0, 1, 8, 0, 0) });
    expect(keys).toContain("2026-01");
    expect(keys).toContain("2026-12");
    expect(keys).toContain("2027-01");
    expect(keys.at(-1)).toBe("2028-12");
  });

  it("starts earlier when a ledger date is before 2026", () => {
    const keys = helpers.buildMonthKeys({
      now: new Date(2027, 0, 1),
      dates: ["2025-11-02", "2026-02-01"],
    });
    expect(keys[0]).toBe("2025-11");
    expect(keys).toContain("2026-01");
    expect(keys).toContain("2027-01");
  });

  it("collects YYYY-MM-DD dates from every ledger and ignores junk", () => {
    expect(
      helpers.collectLedgerDates([
        [{ date: "2026-02-01" }, { date: "not-a-date" }],
        [{ date: "2027-01-02" }],
        null,
        [{ date: "2026-12-31" }, {}],
      ]),
    ).toEqual(["2026-02-01", "2027-01-02", "2026-12-31"]);
  });

  it("no longer builds the picker from only the current calendar year", () => {
    expect(html).not.toContain("Generate all 12 months for current year");
    expect(html).toContain("buildMonthKeys(");
    expect(html).toContain("populateMonthlyBudgetSelector();");
  });
});
