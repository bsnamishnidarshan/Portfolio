import { describe, expect, it } from "vitest";
import {
  ADVERSARIAL_TEST_CASES,
  PRESET_QUERIES,
  executeSandboxQuery,
  inspectSqlSecurity,
} from "@/lib/sqlSandbox";

describe("SQLPilot Browser Security Guard & sql.js WASM Sandbox", () => {
  it("blocks 100% (41/41) of adversarial SQL injection, exfiltration, and evasion payloads", () => {
    expect(ADVERSARIAL_TEST_CASES).toHaveLength(41);

    const failures: string[] = [];
    for (const tc of ADVERSARIAL_TEST_CASES) {
      const verdict = inspectSqlSecurity(tc.payload);
      if (verdict.allowed || verdict.violations.length === 0) {
        failures.push(`${tc.id} (${tc.description}): ${tc.payload}`);
      }
    }

    expect(failures).toEqual([]);
  });

  it("allows valid SELECT and WITH CTE queries and clamps LIMIT <= 500", () => {
    const q1 = inspectSqlSecurity("SELECT city_name, city_code FROM cities ORDER BY city_id");
    expect(q1.allowed).toBe(true);
    expect(q1.rewrittenSql).toMatch(/LIMIT 500$/);

    const q2 = inspectSqlSecurity("SELECT order_id FROM orders LIMIT 9999");
    expect(q2.allowed).toBe(true);
    expect(q2.rewrittenSql).toMatch(/LIMIT 500$/);

    const q3 = inspectSqlSecurity(
      "WITH city_orders AS (SELECT store_id, COUNT(*) AS cnt FROM orders GROUP BY store_id) SELECT store_id, cnt FROM city_orders LIMIT 10"
    );
    expect(q3.allowed).toBe(true);
    expect(q3.rewrittenSql).toMatch(/LIMIT 10$/);
  });

  it("executes all curated analytical preset queries in sql.js WASM with EXPLAIN plans", async () => {
    for (const preset of PRESET_QUERIES) {
      const res = await executeSandboxQuery(preset.sql);
      expect(res.security.allowed).toBe(true);
      expect(res.rowCount).toBeGreaterThan(0);
      expect(res.columns.length).toBeGreaterThan(1);
      expect(res.explainPlan.length).toBeGreaterThan(0);
    }
  });

  it("prevents blocked DDL statements from mutating the in-memory SQLite database", async () => {
    const attack = await executeSandboxQuery("DROP TABLE orders;");
    expect(attack.security.allowed).toBe(false);
    expect(attack.rowCount).toBe(0);

    const verify = await executeSandboxQuery("SELECT COUNT(*) AS total_orders FROM orders");
    expect(verify.security.allowed).toBe(true);
    expect(Number(verify.rows[0]?.total_orders)).toBe(500);
  });
});
