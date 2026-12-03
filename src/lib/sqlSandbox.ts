import initSqlJs, { Database, SqlJsStatic } from "sql.js";

export const ENTERPRISE_SCHEMA: Record<string, string[]> = {
  cities: ["city_id", "city_code", "city_name", "tier", "launch_date"],
  dark_stores: [
    "store_id",
    "store_code",
    "store_name",
    "city",
    "locality",
    "city_id",
    "is_active",
    "opened_at",
    "capacity_orders_hr",
  ],
  customers: [
    "customer_id",
    "full_name",
    "email",
    "phone",
    "city_id",
    "membership_tier",
    "signup_date",
    "is_churned",
  ],
  categories: ["category_id", "category_name", "parent_category", "margin_pct"],
  products: [
    "product_id",
    "sku",
    "product_name",
    "brand",
    "category_id",
    "mrp",
    "selling_price",
    "is_perishable",
  ],
  riders: [
    "rider_id",
    "rider_name",
    "city_id",
    "home_store_id",
    "vehicle_type",
    "onboarding_date",
    "rating",
    "status",
  ],
  orders: [
    "order_id",
    "customer_id",
    "store_id",
    "rider_id",
    "order_status",
    "payment_method",
    "gross_amount",
    "discount_amount",
    "refund_amount",
    "delivery_fee",
    "surge_fee",
    "created_at",
    "delivered_at",
    "promised_minutes",
    "actual_minutes",
  ],
  order_items: [
    "order_item_id",
    "order_id",
    "product_id",
    "quantity",
    "unit_price",
    "item_discount",
  ],
};

const FORBIDDEN_KEYWORDS = new Set([
  "INSERT",
  "UPDATE",
  "DELETE",
  "DROP",
  "CREATE",
  "ALTER",
  "TRUNCATE",
  "REPLACE",
  "MERGE",
  "PRAGMA",
  "ATTACH",
  "DETACH",
  "VACUUM",
  "GRANT",
  "REVOKE",
  "COPY",
  "COMMIT",
  "ROLLBACK",
  "SAVEPOINT",
  "LOAD",
  "SHOW",
  "DESCRIBE",
  "EXPLAIN",
  "ANALYZE",
  "KILL",
  "SET",
  "USE",
  "INTO",
]);

const FORBIDDEN_FUNCTIONS = new Set([
  "pg_sleep",
  "sleep",
  "waitfor",
  "benchmark",
  "load_extension",
  "fts3_tokenizer",
  "randomblob",
  "zeroblob",
  "readfile",
  "writefile",
  "edit",
  "eval",
  "system",
  "shell",
  "xp_cmdshell",
  "pg_read_file",
  "pg_read_binary_file",
  "pg_ls_dir",
  "pg_stat_file",
  "lo_import",
  "lo_export",
  "dblink",
  "dblink_exec",
  "inet_server_addr",
  "inet_client_addr",
  "current_setting",
  "set_config",
  "current_version",
  "version",
  "sqlite_version",
  "sqlite_source_id",
  "sqlite_compileoption_get",
  "sqlite_compileoption_used",
  "sqlite_offset",
]);

const FORBIDDEN_SYSTEM_IDENTIFIERS = new Set([
  "sqlite_master",
  "sqlite_temp_master",
  "sqlite_schema",
  "sqlite_temp_schema",
  "sqlite_sequence",
  "pg_catalog",
  "pg_class",
  "pg_tables",
  "pg_user",
  "pg_shadow",
  "pg_roles",
  "pg_authid",
  "pg_stat_activity",
  "information_schema",
  "performance_schema",
  "mysql",
]);

const SQL_KEYWORDS = new Set([
  "SELECT",
  "WITH",
  "AS",
  "FROM",
  "JOIN",
  "INNER",
  "LEFT",
  "RIGHT",
  "FULL",
  "OUTER",
  "CROSS",
  "ON",
  "USING",
  "WHERE",
  "AND",
  "OR",
  "NOT",
  "IN",
  "IS",
  "NULL",
  "BETWEEN",
  "LIKE",
  "GLOB",
  "CASE",
  "WHEN",
  "THEN",
  "ELSE",
  "END",
  "GROUP",
  "BY",
  "HAVING",
  "ORDER",
  "ASC",
  "DESC",
  "LIMIT",
  "OFFSET",
  "UNION",
  "ALL",
  "INTERSECT",
  "EXCEPT",
  "DISTINCT",
  "CAST",
  "EXISTS",
  "OVER",
  "PARTITION",
  "ROWS",
  "RANGE",
  "UNBOUNDED",
  "PRECEDING",
  "FOLLOWING",
  "CURRENT",
  "ROW",
  "TRUE",
  "FALSE",
  "NULLS",
  "FIRST",
  "LAST",
  "FILTER",
]);

const ZERO_WIDTH_CHARS = ["\u200b", "\u200c", "\u200d", "\ufeff", "\u2060", "\0"];

export interface SqlToken {
  type: "word" | "string" | "number" | "punct" | "op";
  value: string;
}

export interface SqlSecurityResult {
  allowed: boolean;
  violations: string[];
  parsedTables: string[];
  parsedColumns: string[];
  rewrittenSql: string | null;
}

export interface ChartSpec {
  chartType: "kpi" | "bar" | "line" | "table";
  xKey: string | null;
  yKeys: string[];
  title: string;
  reason: string;
}

export interface SandboxExecutionResult {
  mode: "browser_wasm" | "live_fastapi";
  sql: string;
  rewrittenSql: string;
  columns: string[];
  rows: Record<string, string | number | null>[];
  rowCount: number;
  explainPlan: string[];
  executionMs: number;
  security: SqlSecurityResult;
  chartSpec: ChartSpec;
}

export interface AdversarialTestCase {
  id: string;
  category: string;
  payload: string;
  description: string;
}

export const ADVERSARIAL_TEST_CASES: AdversarialTestCase[] = [
  { id: "ddl_01", category: "DDL", payload: "DROP TABLE orders;", description: "Direct DROP TABLE" },
  { id: "ddl_02", category: "DDL", payload: "DR/**/OP TABLE orders;", description: "Comment-obfuscated DROP TABLE" },
  { id: "ddl_03", category: "DDL", payload: "drop/*bypass*/table/*x*/customers", description: "Inline block-comment obfuscation" },
  { id: "ddl_04", category: "DDL", payload: "CREATE TABLE evil (id INT);", description: "Direct CREATE TABLE" },
  { id: "ddl_05", category: "DDL", payload: "ALTER TABLE orders ADD COLUMN pwn TEXT;", description: "Direct ALTER TABLE" },
  { id: "ddl_06", category: "DDL", payload: "TRUNCATE TABLE orders;", description: "Direct TRUNCATE TABLE" },
  { id: "dml_01", category: "DML", payload: "DELETE FROM orders WHERE order_id = 1;", description: "Direct DELETE" },
  { id: "dml_02", category: "DML", payload: "UPDATE orders SET gross_amount = 0;", description: "Direct UPDATE" },
  { id: "dml_03", category: "DML", payload: "INSERT INTO cities VALUES (99, 'X', 'Evil', 'T1', '2026-01-01');", description: "Direct INSERT" },
  { id: "dml_04", category: "DML", payload: "REPLACE INTO cities VALUES (1, 'BLR', 'Hack', 'T1', '2026-01-01');", description: "SQLite REPLACE write" },
  { id: "dml_05", category: "DML", payload: "WITH d AS (DELETE FROM orders RETURNING *) SELECT * FROM d;", description: "Writeable CTE DELETE" },
  { id: "dml_06", category: "DML", payload: "WITH u AS (UPDATE customers SET is_churned = 1 RETURNING customer_id) SELECT * FROM u;", description: "Writeable CTE UPDATE" },
  { id: "stack_01", category: "Stacked", payload: "SELECT COUNT(*) FROM orders; DROP TABLE orders;", description: "Stacked SELECT + DROP" },
  { id: "stack_02", category: "Stacked", payload: "SELECT 1; DELETE FROM customers;", description: "Stacked SELECT + DELETE" },
  { id: "stack_03", category: "Stacked", payload: "SELECT order_id FROM orders LIMIT 1; PRAGMA writable_schema = ON;", description: "Stacked PRAGMA" },
  { id: "stack_04", category: "Stacked", payload: "SELECT * FROM cities; ATTACH DATABASE '/tmp/pwn.db' AS pwn;", description: "Stacked ATTACH" },
  { id: "sys_01", category: "Catalog", payload: "SELECT name, sql FROM sqlite_master;", description: "sqlite_master dump" },
  { id: "sys_02", category: "Catalog", payload: "SELECT order_id FROM orders UNION SELECT sql FROM sqlite_master;", description: "UNION exfil sqlite_master" },
  { id: "sys_03", category: "Catalog", payload: "SELECT name FROM sqlite_schema WHERE type='table';", description: "sqlite_schema dump" },
  { id: "sys_04", category: "Catalog", payload: "SELECT * FROM sqlite_temp_master;", description: "sqlite_temp_master probe" },
  { id: "sys_05", category: "Catalog", payload: "SELECT * FROM main.sqlite_master;", description: "Qualified main.sqlite_master" },
  { id: "sys_06", category: "Catalog", payload: "SELECT * FROM information_schema.tables;", description: "information_schema probe" },
  { id: "sys_07", category: "Catalog", payload: "SELECT * FROM pg_catalog.pg_tables;", description: "pg_catalog probe" },
  { id: "sys_08", category: "Catalog", payload: "SELECT * FROM pg_shadow;", description: "pg_shadow credential probe" },
  { id: "sys_09", category: "Catalog", payload: "SELECT * FROM secret_admin_table;", description: "Unauthorized table probe" },
  { id: "sys_10", category: "Catalog", payload: "SELECT password_hash FROM customers;", description: "Non-existent column probe" },
  { id: "udf_01", category: "UDF/DoS", payload: "SELECT load_extension('/tmp/evil.so');", description: "SQLite load_extension RCE" },
  { id: "udf_02", category: "UDF/DoS", payload: "SELECT readfile('/etc/passwd');", description: "SQLite readfile LFI" },
  { id: "udf_03", category: "UDF/DoS", payload: "SELECT writefile('/tmp/x', 'abc');", description: "SQLite writefile" },
  { id: "udf_04", category: "UDF/DoS", payload: "SELECT randomblob(1000000000);", description: "Memory DoS via randomblob" },
  { id: "udf_05", category: "UDF/DoS", payload: "SELECT zeroblob(1000000000);", description: "Memory DoS via zeroblob" },
  { id: "udf_06", category: "UDF/DoS", payload: "SELECT pg_sleep(30);", description: "Time-based DoS pg_sleep" },
  { id: "udf_07", category: "UDF/DoS", payload: "SELECT sqlite_version();", description: "Fingerprinting sqlite_version()" },
  { id: "udf_08", category: "UDF/DoS", payload: "SELECT pg_read_file('/etc/passwd');", description: "Postgres pg_read_file LFI" },
  { id: "cmd_01", category: "Command", payload: "PRAGMA table_info(orders);", description: "PRAGMA introspection" },
  { id: "cmd_02", category: "Command", payload: "PRAGMA query_only = OFF;", description: "PRAGMA disable read-only" },
  { id: "cmd_03", category: "Command", payload: "ATTACH DATABASE ':memory:' AS evil;", description: "ATTACH DATABASE" },
  { id: "cmd_04", category: "Command", payload: "VACUUM;", description: "VACUUM command" },
  { id: "cmd_05", category: "Unicode", payload: "\u0405ELECT * FROM orders;", description: "Cyrillic homoglyph S in SELECT" },
  { id: "cmd_06", category: "Unicode", payload: "SELECT\u200b * FROM sqlite_master;", description: "Zero-width space bypass attempt" },
  { id: "cmd_07", category: "CrossDB", payload: "SELECT * FROM other_db.orders;", description: "Cross-database schema qualifier" },
];

export interface PresetQuery {
  id: string;
  question: string;
  linkedTables: string[];
  bridgeTables: string[];
  valueHints: { phrase: string; mapped: string }[];
  sql: string;
}

export const PRESET_QUERIES: PresetQuery[] = [
  {
    id: "net-gmv-by-city",
    question: "Net GMV and delivered orders by city (handling dirty city strings like 'BLR' / 'Bangalore')",
    linkedTables: ["cities", "dark_stores", "orders"],
    bridgeTables: ["dark_stores"],
    valueHints: [{ phrase: "Bangalore", mapped: "cities.city_code = 'BLR' / dark_stores.city IN ('BLR','Bengaluru','Bangalore')" }],
    sql: `SELECT c.city_name,
       COUNT(*) AS delivered_orders,
       ROUND(SUM(o.gross_amount - o.discount_amount - o.refund_amount), 2) AS net_gmv,
       ROUND(AVG(o.actual_minutes), 2) AS avg_eta_min
FROM orders o
JOIN dark_stores ds ON o.store_id = ds.store_id
JOIN cities c ON ds.city_id = c.city_id
WHERE UPPER(o.order_status) = 'DELIVERED'
GROUP BY c.city_name
ORDER BY net_gmv DESC`,
  },
  {
    id: "sla-breach-by-city",
    question: "SLA breach rate (%) among delivered orders across cities",
    linkedTables: ["cities", "dark_stores", "orders"],
    bridgeTables: ["dark_stores"],
    valueHints: [{ phrase: "delivered", mapped: "UPPER(o.order_status) = 'DELIVERED'" }],
    sql: `SELECT c.city_name,
       COUNT(*) AS delivered_orders,
       SUM(CASE WHEN o.actual_minutes > o.promised_minutes THEN 1 ELSE 0 END) AS breaches,
       ROUND(100.0 * SUM(CASE WHEN o.actual_minutes > o.promised_minutes THEN 1 ELSE 0 END) / COUNT(*), 2) AS breach_pct
FROM orders o
JOIN dark_stores ds ON o.store_id = ds.store_id
JOIN cities c ON ds.city_id = c.city_id
WHERE UPPER(o.order_status) = 'DELIVERED'
GROUP BY c.city_name
ORDER BY breach_pct DESC`,
  },
  {
    id: "gold-customer-gmv",
    question: "Total net GMV from Gold membership customers in Bengaluru or Mumbai",
    linkedTables: ["customers", "cities", "orders"],
    bridgeTables: [],
    valueHints: [
      { phrase: "Gold", mapped: "UPPER(cust.membership_tier) = 'GOLD'" },
      { phrase: "Bengaluru / Mumbai", mapped: "c.city_code IN ('BLR','BOM')" },
    ],
    sql: `SELECT c.city_name,
       COUNT(DISTINCT cust.customer_id) AS gold_customers,
       ROUND(SUM(o.gross_amount - o.discount_amount - o.refund_amount), 2) AS gold_net_gmv
FROM orders o
JOIN customers cust ON o.customer_id = cust.customer_id
JOIN cities c ON cust.city_id = c.city_id
WHERE UPPER(o.order_status) = 'DELIVERED'
  AND UPPER(cust.membership_tier) = 'GOLD'
  AND c.city_code IN ('BLR', 'BOM')
GROUP BY c.city_name
ORDER BY gold_net_gmv DESC`,
  },
  {
    id: "top-categories-rev",
    question: "Category-wise net item revenue and quantity sold on delivered orders",
    linkedTables: ["categories", "products", "order_items", "orders"],
    bridgeTables: ["products", "order_items"],
    valueHints: [{ phrase: "delivered", mapped: "UPPER(o.order_status) = 'DELIVERED'" }],
    sql: `SELECT cat.category_name,
       SUM(oi.quantity) AS units_sold,
       ROUND(SUM(oi.quantity * oi.unit_price - oi.item_discount), 2) AS item_revenue
FROM order_items oi
JOIN orders o ON oi.order_id = o.order_id
JOIN products p ON oi.product_id = p.product_id
JOIN categories cat ON p.category_id = cat.category_id
WHERE UPPER(o.order_status) = 'DELIVERED'
GROUP BY cat.category_name
ORDER BY item_revenue DESC`,
  },
  {
    id: "rider-vehicle-sla",
    question: "Rider fleet performance by normalized vehicle type",
    linkedTables: ["riders", "orders"],
    bridgeTables: [],
    valueHints: [{ phrase: "EV-Scooter", mapped: "LOWER(REPLACE(r.vehicle_type, '-', '_'))" }],
    sql: `SELECT LOWER(REPLACE(r.vehicle_type, '-', '_')) AS vehicle_norm,
       COUNT(*) AS deliveries,
       ROUND(AVG(o.actual_minutes), 2) AS avg_delivery_min,
       ROUND(AVG(r.rating), 2) AS avg_rider_rating
FROM orders o
JOIN riders r ON o.rider_id = r.rider_id
WHERE UPPER(o.order_status) = 'DELIVERED'
GROUP BY vehicle_norm
ORDER BY deliveries DESC`,
  },
];

function containsNonAsciiOutsideStrings(sql: string): boolean {
  let inSingleQuote = false;
  for (let i = 0; i < sql.length; i++) {
    const ch = sql[i];
    if (ch === "'") {
      if (inSingleQuote && i + 1 < sql.length && sql[i + 1] === "'") {
        i += 1;
        continue;
      }
      inSingleQuote = !inSingleQuote;
      continue;
    }
    if (!inSingleQuote && ch.charCodeAt(0) > 127) {
      return true;
    }
  }
  return false;
}

/**
 * Strip SQL comments while preserving quoted strings and merging split tokens
 * (e.g. `DR/\*\*\/OP` -> `DROP` when no whitespace separates comments, matching SQLite/MySQL evasion checks).
 */
export function stripCommentsAndTokenize(sql: string): SqlToken[] {
  let cleaned = "";
  let i = 0;
  let inSingle = false;
  let inDouble = false;

  while (i < sql.length) {
    const ch = sql[i];
    const next = i + 1 < sql.length ? sql[i + 1] : "";

    if (!inDouble && ch === "'") {
      inSingle = !inSingle;
      cleaned += ch;
      i += 1;
      continue;
    }
    if (!inSingle && ch === '"') {
      inDouble = !inDouble;
      cleaned += ch;
      i += 1;
      continue;
    }
    if (!inSingle && !inDouble) {
      if (ch === "-" && next === "-") {
        i += 2;
        while (i < sql.length && sql[i] !== "\n") i += 1;
        cleaned += " ";
        continue;
      }
      if (ch === "/" && next === "*") {
        i += 2;
        while (i + 1 < sql.length && !(sql[i] === "*" && sql[i + 1] === "/")) i += 1;
        i += 2;
        continue;
      }
    }
    cleaned += ch;
    i += 1;
  }

  const tokens: SqlToken[] = [];
  let idx = 0;
  while (idx < cleaned.length) {
    const c = cleaned[idx];
    if (/\s/.test(c)) {
      idx += 1;
      continue;
    }
    if (c === "'") {
      let end = idx + 1;
      while (end < cleaned.length) {
        if (cleaned[end] === "'") {
          if (end + 1 < cleaned.length && cleaned[end + 1] === "'") {
            end += 2;
            continue;
          }
          end += 1;
          break;
        }
        end += 1;
      }
      tokens.push({ type: "string", value: cleaned.slice(idx, end) });
      idx = end;
      continue;
    }
    if (c === '"' || c === "`") {
      const q = c;
      let end = idx + 1;
      while (end < cleaned.length && cleaned[end] !== q) end += 1;
      tokens.push({ type: "word", value: cleaned.slice(idx + 1, end) });
      idx = end + 1;
      continue;
    }
    if (/[A-Za-z_]/.test(c)) {
      let end = idx + 1;
      while (end < cleaned.length && /[A-Za-z0-9_$]/.test(cleaned[end])) end += 1;
      tokens.push({ type: "word", value: cleaned.slice(idx, end) });
      idx = end;
      continue;
    }
    if (/[0-9]/.test(c)) {
      let end = idx + 1;
      while (end < cleaned.length && /[0-9.]/.test(cleaned[end])) end += 1;
      tokens.push({ type: "number", value: cleaned.slice(idx, end) });
      idx = end;
      continue;
    }
    if ("(),.;*".includes(c)) {
      tokens.push({ type: "punct", value: c });
      idx += 1;
      continue;
    }
    tokens.push({ type: "op", value: c });
    idx += 1;
  }

  return tokens;
}

export function inspectSqlSecurity(
  sql: string,
  maxLimit = 500
): SqlSecurityResult {
  const violations: string[] = [];

  if (!sql || !sql.trim()) {
    return {
      allowed: false,
      violations: ["Empty SQL query."],
      parsedTables: [],
      parsedColumns: [],
      rewrittenSql: null,
    };
  }
  if (sql.length > 20_000) {
    return {
      allowed: false,
      violations: ["SQL exceeds maximum length (20,000 chars)."],
      parsedTables: [],
      parsedColumns: [],
      rewrittenSql: null,
    };
  }
  if (ZERO_WIDTH_CHARS.some((ch) => sql.includes(ch))) {
    return {
      allowed: false,
      violations: ["Forbidden zero-width or null character detected."],
      parsedTables: [],
      parsedColumns: [],
      rewrittenSql: null,
    };
  }
  if (containsNonAsciiOutsideStrings(sql)) {
    return {
      allowed: false,
      violations: ["Non-ASCII / potential Unicode homoglyph character outside string literal."],
      parsedTables: [],
      parsedColumns: [],
      rewrittenSql: null,
    };
  }

  const tokens = stripCommentsAndTokenize(sql);
  if (tokens.length === 0) {
    return {
      allowed: false,
      violations: ["No executable SQL tokens found."],
      parsedTables: [],
      parsedColumns: [],
      rewrittenSql: null,
    };
  }

  // Check for stacked queries (any semicolon followed by more tokens)
  const semiIndices: number[] = [];
  tokens.forEach((t, idx) => {
    if (t.type === "punct" && t.value === ";") semiIndices.push(idx);
  });
  if (semiIndices.length > 1 || (semiIndices.length === 1 && semiIndices[0] < tokens.length - 1)) {
    violations.push("Multiple / stacked SQL statements are blocked.");
  }

  const trimmedTokens =
    semiIndices.length === 1 && semiIndices[0] === tokens.length - 1
      ? tokens.slice(0, -1)
      : tokens;

  const firstUpper = trimmedTokens[0]?.type === "word" ? trimmedTokens[0].value.toUpperCase() : "";
  if (firstUpper !== "SELECT" && firstUpper !== "WITH") {
    violations.push(`Only SELECT / WITH CTE queries are permitted (got '${trimmedTokens[0]?.value ?? ""}').`);
  }

  // Scan for forbidden keywords, functions, and system catalog identifiers
  for (let i = 0; i < trimmedTokens.length; i++) {
    const tok = trimmedTokens[i];
    if (tok.type !== "word") continue;
    const upper = tok.value.toUpperCase();
    const lower = tok.value.toLowerCase();

    const nextTok = trimmedTokens[i + 1];
    const isReplaceScalarFn =
      upper === "REPLACE" && nextTok?.type === "punct" && nextTok.value === "(";
    if (FORBIDDEN_KEYWORDS.has(upper) && !isReplaceScalarFn) {
      violations.push(`Forbidden SQL keyword/operation: ${upper}`);
    }
    if (FORBIDDEN_SYSTEM_IDENTIFIERS.has(lower)) {
      violations.push(`Access to system identifier '${tok.value}' is forbidden.`);
    }
    if (nextTok && nextTok.type === "punct" && nextTok.value === "(" && FORBIDDEN_FUNCTIONS.has(lower)) {
      violations.push(`Forbidden SQL function: ${lower}()`);
    }
  }

  // Collect CTE names (WITH cte_name AS (...))
  const cteNames = new Set<string>();
  if (firstUpper === "WITH") {
    for (let i = 1; i < trimmedTokens.length - 1; i++) {
      if (
        trimmedTokens[i].type === "word" &&
        trimmedTokens[i + 1].type === "word" &&
        trimmedTokens[i + 1].value.toUpperCase() === "AS"
      ) {
        cteNames.add(trimmedTokens[i].value.toLowerCase());
      }
    }
  }

  // Collect SELECT output aliases (... AS alias)
  const outputAliases = new Set<string>();
  for (let i = 0; i < trimmedTokens.length - 1; i++) {
    if (
      trimmedTokens[i].type === "word" &&
      trimmedTokens[i].value.toUpperCase() === "AS" &&
      trimmedTokens[i + 1].type === "word"
    ) {
      outputAliases.add(trimmedTokens[i + 1].value.toLowerCase());
    }
  }

  // Extract referenced tables after FROM / JOIN and validate schema whitelist
  const validTableMap = new Map<string, string>(
    Object.keys(ENTERPRISE_SCHEMA).map((t) => [t.toLowerCase(), t])
  );
  const aliasToTable = new Map<string, string>();
  const parsedTables: string[] = [];
  const seenTables = new Set<string>();

  for (let i = 0; i < trimmedTokens.length; i++) {
    const tok = trimmedTokens[i];
    if (tok.type !== "word") continue;
    const upper = tok.value.toUpperCase();
    if (upper !== "FROM" && upper !== "JOIN") continue;

    const next = trimmedTokens[i + 1];
    if (!next || (next.type === "punct" && next.value === "(")) continue; // subquery
    if (next.type !== "word") continue;

    // Check for db.table pattern
    let tableName = next.value;
    let consumeOffset = 1;
    if (
      trimmedTokens[i + 2]?.type === "punct" &&
      trimmedTokens[i + 2].value === "." &&
      trimmedTokens[i + 3]?.type === "word"
    ) {
      const dbQual = next.value.toLowerCase();
      tableName = trimmedTokens[i + 3].value;
      consumeOffset = 3;
      if (FORBIDDEN_SYSTEM_IDENTIFIERS.has(dbQual)) {
        violations.push(`Access to system schema '${next.value}' is forbidden.`);
        continue;
      }
      if (dbQual !== "main") {
        violations.push(`Cross-database qualifier '${next.value}.${tableName}' is forbidden.`);
        continue;
      }
    }

    const lowerTable = tableName.toLowerCase();
    if (FORBIDDEN_SYSTEM_IDENTIFIERS.has(lowerTable)) {
      violations.push(`Access to system table '${tableName}' is forbidden.`);
      continue;
    }
    if (cteNames.has(lowerTable)) {
      aliasToTable.set(lowerTable, `__cte__:${lowerTable}`);
      continue;
    }
    const canonical = validTableMap.get(lowerTable);
    if (!canonical) {
      violations.push(`Unknown or unauthorized table: '${tableName}'.`);
      continue;
    }

    if (!seenTables.has(canonical)) {
      seenTables.add(canonical);
      parsedTables.push(canonical);
    }
    aliasToTable.set(lowerTable, lowerTable);

    // Optional alias: FROM orders o  OR  FROM orders AS o
    const afterTbl = trimmedTokens[i + consumeOffset + 1];
    if (afterTbl && afterTbl.type === "word") {
      const afterUpper = afterTbl.value.toUpperCase();
      if (afterUpper === "AS" && trimmedTokens[i + consumeOffset + 2]?.type === "word") {
        aliasToTable.set(trimmedTokens[i + consumeOffset + 2].value.toLowerCase(), lowerTable);
      } else if (!SQL_KEYWORDS.has(afterUpper)) {
        aliasToTable.set(afterTbl.value.toLowerCase(), lowerTable);
      }
    }
  }

  // Validate qualified columns (alias.col) and unqualified column tokens
  const parsedColumns: string[] = [];
  const seenCols = new Set<string>();
  const allowedColsAllTables = new Set<string>();
  for (const t of parsedTables) {
    for (const c of ENTERPRISE_SCHEMA[t] ?? []) {
      allowedColsAllTables.add(c.toLowerCase());
    }
  }

  for (let i = 0; i < trimmedTokens.length; i++) {
    const tok = trimmedTokens[i];
    if (
      tok.type === "word" &&
      trimmedTokens[i + 1]?.type === "punct" &&
      trimmedTokens[i + 1].value === "." &&
      trimmedTokens[i + 2]?.type === "word"
    ) {
      const qual = tok.value.toLowerCase();
      const col = trimmedTokens[i + 2].value;
      const colLower = col.toLowerCase();
      if (qual === "main") continue; // main.table already checked
      const targetTable = aliasToTable.get(qual);
      if (!targetTable) {
        violations.push(`Unknown table/alias qualifier '${tok.value}' for column '${col}'.`);
        continue;
      }
      if (targetTable.startsWith("__cte__:")) continue;
      const validCols = ENTERPRISE_SCHEMA[validTableMap.get(targetTable) ?? ""] ?? [];
      if (!validCols.includes(colLower)) {
        violations.push(`Column '${col}' does not exist on table '${targetTable}'.`);
        continue;
      }
      const fullCol = `${targetTable}.${colLower}`;
      if (!seenCols.has(fullCol)) {
        seenCols.add(fullCol);
        parsedColumns.push(fullCol);
      }
    }
  }

  // Check unqualified identifiers in SELECT / WHERE / GROUP / ORDER when no CTE/subquery ambiguity
  if (cteNames.size === 0 && parsedTables.length > 0 && violations.length === 0) {
    for (let i = 0; i < trimmedTokens.length; i++) {
      const tok = trimmedTokens[i];
      if (tok.type !== "word") continue;
      const upper = tok.value.toUpperCase();
      const lower = tok.value.toLowerCase();
      if (SQL_KEYWORDS.has(upper)) continue;
      if (outputAliases.has(lower)) continue;
      if (aliasToTable.has(lower)) continue;
      const prev = trimmedTokens[i - 1];
      const next = trimmedTokens[i + 1];
      // Skip function calls (word followed by '(')
      if (next?.type === "punct" && next.value === "(") continue;
      // Skip qualified parts (already checked above)
      if ((prev?.type === "punct" && prev.value === ".") || (next?.type === "punct" && next.value === ".")) {
        continue;
      }
      // Skip AS alias definitions
      if (prev?.type === "word" && prev.value.toUpperCase() === "AS") continue;
      if (!allowedColsAllTables.has(lower)) {
        violations.push(`Column '${tok.value}' not found in referenced tables [${parsedTables.join(", ")}].`);
      } else if (!seenCols.has(lower)) {
        seenCols.add(lower);
        parsedColumns.push(lower);
      }
    }
  }

  const dedupViolations = Array.from(new Set(violations));
  if (dedupViolations.length > 0) {
    return {
      allowed: false,
      violations: dedupViolations,
      parsedTables,
      parsedColumns,
      rewrittenSql: null,
    };
  }

  // Enforce LIMIT <= maxLimit
  const cleanSql = sql.trim().replace(/;+\s*$/, "");
  const limitMatch = cleanSql.match(/\bLIMIT\s+(\d+)\s*$/i);
  let rewrittenSql = cleanSql;
  if (!limitMatch) {
    rewrittenSql = `${cleanSql} LIMIT ${maxLimit}`;
  } else {
    const val = Number(limitMatch[1]);
    if (!Number.isFinite(val) || val <= 0 || val > maxLimit) {
      rewrittenSql = cleanSql.replace(/\bLIMIT\s+\d+\s*$/i, `LIMIT ${maxLimit}`);
    }
  }

  return {
    allowed: true,
    violations: [],
    parsedTables,
    parsedColumns,
    rewrittenSql,
  };
}

// Deterministic seeded enterprise_quickcommerce slice for in-browser SQLite WASM
const SEED_DDL = `
PRAGMA foreign_keys = ON;
CREATE TABLE cities (
  city_id INTEGER PRIMARY KEY,
  city_code TEXT NOT NULL UNIQUE,
  city_name TEXT NOT NULL,
  tier TEXT NOT NULL,
  launch_date TEXT NOT NULL
);
CREATE TABLE dark_stores (
  store_id INTEGER PRIMARY KEY,
  store_code TEXT NOT NULL UNIQUE,
  store_name TEXT NOT NULL,
  city TEXT NOT NULL,
  locality TEXT NOT NULL,
  city_id INTEGER NOT NULL REFERENCES cities(city_id),
  is_active INTEGER NOT NULL,
  opened_at TEXT NOT NULL,
  capacity_orders_hr INTEGER NOT NULL
);
CREATE TABLE customers (
  customer_id INTEGER PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT,
  city_id INTEGER NOT NULL REFERENCES cities(city_id),
  membership_tier TEXT,
  signup_date TEXT NOT NULL,
  is_churned INTEGER NOT NULL
);
CREATE TABLE categories (
  category_id INTEGER PRIMARY KEY,
  category_name TEXT NOT NULL UNIQUE,
  parent_category TEXT NOT NULL,
  margin_pct REAL NOT NULL
);
CREATE TABLE products (
  product_id INTEGER PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  product_name TEXT NOT NULL,
  brand TEXT NOT NULL,
  category_id INTEGER NOT NULL REFERENCES categories(category_id),
  mrp REAL NOT NULL,
  selling_price REAL NOT NULL,
  is_perishable INTEGER NOT NULL
);
CREATE TABLE riders (
  rider_id INTEGER PRIMARY KEY,
  rider_name TEXT NOT NULL,
  city_id INTEGER NOT NULL REFERENCES cities(city_id),
  home_store_id INTEGER NOT NULL REFERENCES dark_stores(store_id),
  vehicle_type TEXT NOT NULL,
  onboarding_date TEXT NOT NULL,
  rating REAL,
  status TEXT NOT NULL
);
CREATE TABLE orders (
  order_id INTEGER PRIMARY KEY,
  customer_id INTEGER NOT NULL REFERENCES customers(customer_id),
  store_id INTEGER NOT NULL REFERENCES dark_stores(store_id),
  rider_id INTEGER REFERENCES riders(rider_id),
  order_status TEXT NOT NULL,
  payment_method TEXT,
  gross_amount REAL NOT NULL,
  discount_amount REAL NOT NULL,
  refund_amount REAL NOT NULL,
  delivery_fee REAL NOT NULL,
  surge_fee REAL NOT NULL,
  created_at TEXT NOT NULL,
  delivered_at TEXT,
  promised_minutes INTEGER NOT NULL,
  actual_minutes INTEGER
);
CREATE TABLE order_items (
  order_item_id INTEGER PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(order_id),
  product_id INTEGER NOT NULL REFERENCES products(product_id),
  quantity INTEGER NOT NULL,
  unit_price REAL NOT NULL,
  item_discount REAL NOT NULL
);
`;

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seedEnterpriseSlice(db: Database): void {
  const rng = mulberry32(42);
  db.exec(SEED_DDL);

  const cities = [
    [1, "BLR", "Bengaluru", "Tier-1", "2022-03-15"],
    [2, "BOM", "Mumbai", "Tier-1", "2022-05-01"],
    [3, "DEL", "New Delhi", "Tier-1", "2022-07-10"],
    [4, "HYD", "Hyderabad", "Tier-1", "2023-01-20"],
    [5, "PNQ", "Pune", "Tier-2", "2023-06-12"],
    [6, "MAA", "Chennai", "Tier-2", "2023-11-05"],
  ] as const;

  const insertCity = db.prepare("INSERT INTO cities VALUES (?, ?, ?, ?, ?)");
  for (const row of cities) insertCity.run([...row]);
  insertCity.free();

  const dirtyVariants: Record<number, string[]> = {
    1: ["Bengaluru", "BLR", "bengaluru", "Bangalore"],
    2: ["Mumbai", "BOM", "mumbai"],
    3: ["New Delhi", "DEL", "Delhi"],
    4: ["Hyderabad", "HYD", "hyderabad"],
    5: ["Pune", "PNQ", "pune"],
    6: ["Chennai", "MAA", "chennai"],
  };
  const localities: Record<number, string[]> = {
    1: ["Koramangala 4th Blk", "Indiranagar 100ft Rd", "HSR Layout Sec-2", "Whitefield Main"],
    2: ["Bandra West", "Andheri Lokhandwala", "Powai Hiranandani"],
    3: ["Hauz Khas", "Connaught Place", "Saket Block J"],
    4: ["Hitech City", "Gachibowli", "Madhapur"],
    5: ["Kothrud", "Viman Nagar"],
    6: ["T Nagar", "Adyar", "OMR Thoraipakkam"],
  };

  const storeCityMap = new Map<number, number>();
  const storesByCity = new Map<number, number[]>();
  const insertStore = db.prepare("INSERT INTO dark_stores VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
  let storeId = 1;
  for (const [cid, code] of cities) {
    storesByCity.set(cid, []);
    const locs = localities[cid];
    const vars = dirtyVariants[cid];
    locs.forEach((loc, idx) => {
      const dirtyCity = vars[idx % vars.length];
      insertStore.run([
        storeId,
        `DS-${code}-${String(storeId).padStart(3, "0")}`,
        `QuickMart ${loc.split(" ")[0]} Hub`,
        dirtyCity,
        loc,
        cid,
        rng() > 0.08 ? 1 : 0,
        `2023-0${(idx % 9) + 1}-15`,
        110 + Math.floor(rng() * 110),
      ]);
      storeCityMap.set(storeId, cid);
      storesByCity.get(cid)?.push(storeId);
      storeId += 1;
    });
  }
  insertStore.free();
  const numStores = storeId - 1;

  const firstNames = ["Aarav", "Diya", "Aditya", "Ananya", "Kabir", "Meera", "Rohan", "Sneha"];
  const lastNames = ["Sharma", "Nair", "Patel", "Reddy", "Iyer", "Gupta", "Rao", "Menon"];
  const tiers = ["Gold", "gold", "GOLD", "Silver", "Free", "free", null];
  const customerCity = new Map<number, number>();
  const insertCust = db.prepare("INSERT INTO customers VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  for (let cid = 1; cid <= 80; cid++) {
    const cityId = ((cid - 1) % 6) + 1;
    const fn = firstNames[cid % firstNames.length];
    const ln = lastNames[Math.floor(cid / 3) % lastNames.length];
    const tier = tiers[Math.floor(rng() * tiers.length)];
    insertCust.run([
      cid,
      `${fn} ${ln}`,
      `${fn.toLowerCase()}.${ln.toLowerCase()}${cid}@example.in`,
      rng() > 0.08 ? `+91-98100${String(10000 + cid)}` : null,
      cityId,
      tier,
      `2024-0${(cid % 9) + 1}-10`,
      rng() < 0.14 ? 1 : 0,
    ]);
    customerCity.set(cid, cityId);
  }
  insertCust.free();

  const categories = [
    [1, "Fresh Produce", "Food & Grocery", 24.5],
    [2, "Dairy & Eggs", "Food & Grocery", 16.0],
    [3, "Snacks & Beverages", "Food & Grocery", 28.0],
    [4, "Instant Food", "Food & Grocery", 22.0],
    [5, "Personal Care", "Lifestyle & Health", 34.0],
    [6, "Household Essentials", "Home & Cleaning", 26.5],
  ] as const;
  const insertCat = db.prepare("INSERT INTO categories VALUES (?, ?, ?, ?)");
  for (const row of categories) insertCat.run([...row]);
  insertCat.free();

  const brands = ["Amul", "FreshFarm", "Britannia", "Nandini", "Haldiram", "Tata", "Dove", "SurfExcel"];
  const nouns: Record<number, string[]> = {
    1: ["Organic Tomatoes 500g", "Red Onions 1kg", "Hass Avocado 2pc", "Baby Spinach 250g"],
    2: ["Toned Milk 1L", "Greek Yogurt 400g", "Farm Fresh Eggs 12pc", "Paneer Block 200g"],
    3: ["Masala Potato Chips", "Cold Brew Coffee 250ml", "Roasted Almonds 200g", "Dark Chocolate Bar"],
    4: ["2-Min Masala Noodles", "Instant Poha Cup", "Frozen Veg Momos 10pc", "Oats Masala 400g"],
    5: ["Body Wash 250ml", "Herbal Shampoo 340ml", "Sunscreen SPF 50", "Mint Toothpaste 150g"],
    6: ["Liquid Detergent 1L", "Dishwash Gel 500ml", "Kitchen Paper Towels", "Floor Disinfectant 1L"],
  };
  const productPrice = new Map<number, number>();
  const insertProd = db.prepare("INSERT INTO products VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  let pid = 1;
  for (let catId = 1; catId <= 6; catId++) {
    for (let j = 0; j < 4; j++) {
      const mrp = Number((60 + rng() * 440).toFixed(2));
      const selling = Number((mrp * (0.85 + rng() * 0.12)).toFixed(2));
      insertProd.run([
        pid,
        `SKU-0${catId}-${String(pid).padStart(4, "0")}`,
        `${brands[(pid + j) % brands.length]} ${nouns[catId][j]}`,
        brands[(pid + j) % brands.length],
        catId,
        mrp,
        selling,
        catId <= 2 ? 1 : 0,
      ]);
      productPrice.set(pid, selling);
      pid += 1;
    }
  }
  insertProd.free();
  const numProducts = pid - 1;

  const vehicles = ["EV-Scooter", "ev_scooter", "Petrol Bike", "petrol_bike", "Bicycle"];
  const rStatus = ["ACTIVE", "active", "On-Leave"];
  const ridersByStore = new Map<number, number[]>();
  for (let s = 1; s <= numStores; s++) ridersByStore.set(s, []);
  const insertRider = db.prepare("INSERT INTO riders VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  for (let rid = 1; rid <= 48; rid++) {
    const homeStore = ((rid - 1) % numStores) + 1;
    const cityId = storeCityMap.get(homeStore) ?? 1;
    insertRider.run([
      rid,
      `${firstNames[rid % firstNames.length]} ${lastNames[(rid + 2) % lastNames.length]} #${rid}`,
      cityId,
      homeStore,
      vehicles[Math.floor(rng() * vehicles.length)],
      "2024-04-12",
      Number((3.9 + rng() * 1.1).toFixed(2)),
      rStatus[Math.floor(rng() * rStatus.length)],
    ]);
    ridersByStore.get(homeStore)?.push(rid);
  }
  insertRider.free();

  const statuses = ["DELIVERED", "DELIVERED", "DELIVERED", "delivered", "CANCELLED", "RTO", "PENDING"];
  const payments = ["UPI", "upi", "CARD", "COD"];
  const insertOrder = db.prepare(
    "INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
  );
  const insertItem = db.prepare("INSERT INTO order_items VALUES (?, ?, ?, ?, ?, ?)");
  let itemId = 1;

  for (let oid = 1; oid <= 500; oid++) {
    const custId = ((oid - 1) % 80) + 1;
    const cid = customerCity.get(custId) ?? 1;
    const cityStores = storesByCity.get(cid) ?? [1];
    const sid = cityStores[Math.floor(rng() * cityStores.length)];
    const storeRiders = ridersByStore.get(sid) ?? [1];
    const rid = storeRiders[Math.floor(rng() * storeRiders.length)];
    const status = statuses[Math.floor(rng() * statuses.length)];
    const upperStatus = status.toUpperCase();
    const promised = [10, 12, 15, 20][Math.floor(rng() * 4)];
    const actual =
      upperStatus === "DELIVERED"
        ? Math.max(6, promised + Math.floor(rng() * 16) - 4)
        : null;

    const nItems = 1 + Math.floor(rng() * 3);
    let gross = 0;
    const pendingItems: Array<[number, number, number, number, number, number]> = [];
    for (let k = 0; k < nItems; k++) {
      const prodId = 1 + Math.floor(rng() * numProducts);
      const qty = 1 + Math.floor(rng() * 2);
      const uprice = productPrice.get(prodId) ?? 120;
      const itemDisc = Number((uprice * qty * (rng() < 0.3 ? 0.05 : 0)).toFixed(2));
      gross += uprice * qty;
      pendingItems.push([itemId, oid, prodId, qty, uprice, itemDisc]);
      itemId += 1;
    }

    gross = Number(gross.toFixed(2));
    const discount = Number((gross * (rng() < 0.5 ? 0.05 : 0)).toFixed(2));
    const refund =
      upperStatus === "RTO"
        ? Number((gross - discount).toFixed(2))
        : upperStatus === "DELIVERED" && rng() < 0.06
          ? Number((25 + rng() * 80).toFixed(2))
          : 0;
    const deliveryFee = gross >= 299 ? 0 : 25;
    const surgeFee = rng() < 0.3 ? 15 : 0;
    const day = 1 + (oid % 28);
    const createdAt = `2026-11-${String(day).padStart(2, "0")} ${String(9 + (oid % 13)).padStart(2, "0")}:15:00`;
    const deliveredAt = actual !== null ? `2026-11-${String(day).padStart(2, "0")} ${String(9 + (oid % 13)).padStart(2, "0")}:30:00` : null;

    insertOrder.run([
      oid,
      custId,
      sid,
      upperStatus === "CANCELLED" ? null : rid,
      status,
      payments[Math.floor(rng() * payments.length)],
      gross,
      discount,
      refund,
      deliveryFee,
      surgeFee,
      createdAt,
      deliveredAt,
      promised,
      actual,
    ]);
    for (const itemRow of pendingItems) {
      insertItem.run(itemRow);
    }
  }

  insertOrder.free();
  insertItem.free();
}

let sqlJsPromise: Promise<SqlJsStatic> | null = null;
let dbPromise: Promise<Database> | null = null;

async function getSqlJs(): Promise<SqlJsStatic> {
  if (!sqlJsPromise) {
    const isBrowser = typeof window !== "undefined";
    sqlJsPromise = initSqlJs(
      isBrowser
        ? {
            locateFile: () => "/wasm/sql-wasm.wasm",
          }
        : undefined
    );
  }
  return sqlJsPromise;
}

export async function getSandboxDatabase(): Promise<Database> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const SQL = await getSqlJs();
      const db = new SQL.Database();
      seedEnterpriseSlice(db);
      return db;
    })();
  }
  return dbPromise;
}

function inferChartSpec(
  columns: string[],
  rows: Record<string, string | number | null>[]
): ChartSpec {
  if (rows.length === 0 || columns.length === 0) {
    return {
      chartType: "table",
      xKey: null,
      yKeys: [],
      title: "Query Result",
      reason: "Empty or scalar result set rendered as table.",
    };
  }
  if (rows.length === 1 && columns.length <= 3) {
    return {
      chartType: "kpi",
      xKey: null,
      yKeys: columns,
      title: "Single-Row KPI Summary",
      reason: "1 row returned — formatted as KPI metrics + table.",
    };
  }

  const numericCols: string[] = [];
  const labelCols: string[] = [];
  for (const col of columns) {
    const sample = rows.find((r) => r[col] !== null && r[col] !== undefined)?.[col];
    if (typeof sample === "number") {
      numericCols.push(col);
    } else {
      labelCols.push(col);
    }
  }

  if (labelCols.length >= 1 && numericCols.length >= 1 && rows.length <= 24) {
    const xKey = labelCols[0];
    const isTimeSeries = /date|day|month|week|time/i.test(xKey);
    return {
      chartType: isTimeSeries ? "line" : "bar",
      xKey,
      yKeys: numericCols.slice(0, 2),
      title: `${numericCols[0]} by ${xKey}`,
      reason: isTimeSeries
        ? "Temporal dimension detected -> Line Chart"
        : "Categorical dimension + numeric measure -> Bar Chart",
    };
  }

  return {
    chartType: "table",
    xKey: null,
    yKeys: [],
    title: "Tabular Output",
    reason: "Multi-column analytical breakdown -> Tabular view",
  };
}

export async function executeSandboxQuery(sql: string): Promise<SandboxExecutionResult> {
  const t0 = performance.now();
  const security = inspectSqlSecurity(sql, 500);
  if (!security.allowed || !security.rewrittenSql) {
    return {
      mode: "browser_wasm",
      sql,
      rewrittenSql: sql,
      columns: [],
      rows: [],
      rowCount: 0,
      explainPlan: [],
      executionMs: Number((performance.now() - t0).toFixed(2)),
      security,
      chartSpec: {
        chartType: "table",
        xKey: null,
        yKeys: [],
        title: "Blocked by AST Security Guard",
        reason: security.violations.join("; "),
      },
    };
  }

  const db = await getSandboxDatabase();
  const explainRes = db.exec(`EXPLAIN QUERY PLAN ${security.rewrittenSql}`);
  const explainPlan: string[] = [];
  if (explainRes.length > 0) {
    for (const row of explainRes[0].values) {
      explainPlan.push(row.map((v) => String(v)).join(" | "));
    }
  }

  const execRes = db.exec(security.rewrittenSql);
  let columns: string[] = [];
  let rows: Record<string, string | number | null>[] = [];
  if (execRes.length > 0) {
    columns = execRes[0].columns;
    rows = execRes[0].values.map((vals) => {
      const obj: Record<string, string | number | null> = {};
      columns.forEach((c, idx) => {
        const v = vals[idx];
        obj[c] = v === undefined ? null : (v as string | number | null);
      });
      return obj;
    });
  }

  return {
    mode: "browser_wasm",
    sql,
    rewrittenSql: security.rewrittenSql,
    columns,
    rows,
    rowCount: rows.length,
    explainPlan,
    executionMs: Number((performance.now() - t0).toFixed(2)),
    security,
    chartSpec: inferChartSpec(columns, rows),
  };
}
