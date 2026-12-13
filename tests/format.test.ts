import { describe, expect, it } from "vitest";
import {
  formatNib,
  ibanFor,
  ibanProblem,
  maskIban,
  money,
  moneyParts,
  parseAmount,
  signedMoney,
} from "@/lib/bank/format";

/**
 * The money formatters. These are the functions a wrong value would show
 * up in first, so the edge cases are the point: zero, negatives, a
 * half-typed amount, and an IBAN with a broken check digit.
 */

describe("parseAmount", () => {
  it.each([
    ["12.50", 1250],
    ["12", 1200],
    ["0.05", 5],
    ["1.5", 150],
    ["€1,200.00", 120000],
    ["  7.07  ", 707],
  ])("reads %s as %i cents", (input, cents) => {
    expect(parseAmount(input)).toBe(cents);
  });

  it.each(["", ".", "abc", "1.234"])("refuses %s", (input) => {
    expect(parseAmount(input)).toBeNull();
  });

  it("drops separators and a sign, because the field only ever holds a positive figure", () => {
    expect(parseAmount("12,5")).toBe(12500);
    expect(parseAmount("-5.00")).toBe(500);
  });
});

describe("money", () => {
  it("formats cents as currency", () => {
    expect(money(1250)).toContain("12.50");
    expect(money(0)).toContain("0.00");
    expect(money(-9000)).toContain("90.00");
  });

  it("splits a negative amount into sign and parts", () => {
    const parts = moneyParts(-1234);
    expect(parts.negative).toBe(true);
    expect(parts.whole.replace(/\D/g, "")).toBe("12");
    expect(parts.fraction).toBe("34");
  });

  it("signs money in with a plus and leaves money out unsigned", () => {
    expect(signedMoney(500).startsWith("+")).toBe(true);
    expect(signedMoney(-500)).not.toContain("+");
  });
});

describe("IBAN and NIB", () => {
  it("builds an IBAN whose check digits validate", () => {
    const iban = ibanFor("0035", "0000", "12345678901");
    expect(iban.startsWith("PT50")).toBe(true);
    expect(ibanProblem(iban)).toBeNull();
  });

  it("rejects a broken check digit", () => {
    const iban = ibanFor("0035", "0000", "12345678901");
    const broken = `${iban.slice(0, -1)}${iban.endsWith("0") ? "1" : "0"}`;
    expect(ibanProblem(broken)).not.toBeNull();
  });

  it("rejects an empty and a too-short IBAN", () => {
    expect(ibanProblem("")).not.toBeNull();
    expect(ibanProblem("PT500")).not.toBeNull();
  });

  it("groups a NIB for printing and masks an account number", () => {
    const nib = "003500001234567890120";
    expect(formatNib(nib).split(" ")).toHaveLength(4);
    expect(maskIban("PT50003500001234567890123")).toBe("••••0123");
  });
});
