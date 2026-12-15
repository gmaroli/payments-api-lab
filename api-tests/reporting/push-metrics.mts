// Reads test-results/results.json (Playwright's JSON report) and sends the numbers to Grafana Cloud
// using the Influx line protocol. In Grafana, "measurement,tags field=value" becomes the metric
// "measurement_field" with the tags as labels.
//
//   node reporting/push-metrics.mts --dry-run     print the lines, send nothing
//   node reporting/push-metrics.mts               send them (needs the three GRAFANA_* variables)
//
// Labels are kept few and stable on purpose. A new label value (a commit SHA, a run ID) creates a new
// series, and the free Grafana Cloud plan allows 10,000 active series.
import { readFileSync } from "node:fs";

type JsonResult = { status: string; duration: number };
type JsonTest = { status: string; results: JsonResult[] };
type JsonSpec = {
  title: string;
  file: string;
  tags: string[];
  tests: JsonTest[];
};
type JsonSuite = { specs?: JsonSpec[]; suites?: JsonSuite[] };
type Report = {
  stats: { duration: number };
  suites: JsonSuite[];
};

type Outcome = "passed" | "failed" | "flaky" | "skipped";
type TestRow = {
  file: string;
  title: string;
  tags: string[];
  outcome: Outcome;
  durationMs: number;
};

const REPORT_FILE = "test-results/results.json";

function collect(suite: JsonSuite, rows: TestRow[]): void {
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests) {
      const outcome: Outcome =
        test.status === "expected"
          ? "passed"
          : test.status === "flaky"
            ? "flaky"
            : test.status === "skipped"
              ? "skipped"
              : "failed";
      rows.push({
        file: spec.file,
        title: spec.title,
        tags: spec.tags,
        outcome,
        durationMs: test.results.reduce((sum, r) => sum + r.duration, 0),
      });
    }
  }
  for (const child of suite.suites ?? []) collect(child, rows);
}

// Influx tag values may not contain commas, spaces or equals signs unescaped.
const tag = (value: string): string => value.replace(/([,= ])/g, "\\$1");

export function buildLines(report: Report, labels: Labels): string[] {
  const rows: TestRow[] = [];
  for (const suite of report.suites) collect(suite, rows);

  const base = `source=${tag(labels.source)},trigger=${tag(labels.trigger)}`;
  const count = (o: Outcome, list: TestRow[]) =>
    list.filter((r) => r.outcome === o).length;
  // Skipped tests are not counted as run, so they do not change the pass rate.
  const rate = (list: TestRow[]) => {
    const run = list.length - count("skipped", list);
    return run === 0 ? 1 : (count("passed", list) + count("flaky", list)) / run;
  };

  const lines: string[] = [
    `playwright_run,${base} tests_total=${rows.length}i,passed=${count("passed", rows)}i,` +
      `failed=${count("failed", rows)}i,flaky=${count("flaky", rows)}i,skipped=${count("skipped", rows)}i,` +
      `pass_rate=${rate(rows)},duration_ms=${Math.round(report.stats.duration)}i`,
  ];

  const tags = new Set(rows.flatMap((r) => r.tags));
  for (const t of [...tags].sort()) {
    const list = rows.filter((r) => r.tags.includes(t));
    lines.push(
      `playwright_tag,${base},tag=${tag(t)} tests_total=${list.length}i,` +
        `failed=${count("failed", list)}i,pass_rate=${rate(list)}`,
    );
  }

  for (const r of rows) {
    if (r.outcome === "skipped") continue;
    const ok = r.outcome === "failed" ? 0 : 1;
    lines.push(
      `playwright_test,${base},file=${tag(r.file)},test=${tag(r.title)} ` +
        `passed=${ok}i,flaky=${r.outcome === "flaky" ? 1 : 0}i,duration_ms=${Math.round(r.durationMs)}i`,
    );
  }
  return lines;
}

export type Labels = { source: string; trigger: string };

async function main(): Promise<void> {
  const dryRun = process.argv.includes("--dry-run");
  const report = JSON.parse(readFileSync(REPORT_FILE, "utf8")) as Report;
  const lines = buildLines(report, {
    // "ci" for runs in GitHub Actions, "local" for runs on a laptop
    source: process.env.GITHUB_ACTIONS ? "ci" : "local",
    // schedule, push or workflow_dispatch in CI; "manual" on a laptop
    trigger: process.env.GITHUB_EVENT_NAME ?? "manual",
  });

  if (dryRun) {
    console.log(lines.join("\n"));
    console.log(`\n${lines.length} lines (dry run, nothing sent)`);
    return;
  }

  const url = process.env.GRAFANA_INFLUX_URL;
  const user = process.env.GRAFANA_USER;
  const token = process.env.GRAFANA_TOKEN;
  if (!url || !user || !token) {
    console.log(
      "GRAFANA_INFLUX_URL, GRAFANA_USER or GRAFANA_TOKEN is not set: skipping the push.",
    );
    return;
  }

  const response = await fetch(url, {
    method: "POST",
    headers: {
      authorization: `Basic ${Buffer.from(`${user}:${token}`).toString("base64")}`,
      "content-type": "text/plain",
    },
    body: lines.join("\n"),
  });
  if (!response.ok) {
    // The token is never printed. The body usually says what is wrong (wrong URL, wrong scope).
    throw new Error(
      `Grafana answered ${response.status}: ${await response.text()}`,
    );
  }
  console.log(
    `Sent ${lines.length} lines to Grafana (status ${response.status})`,
  );
}

// Run only when started from the command line, not when imported.
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((error: unknown) => {
    console.error(error);
    process.exit(1);
  });
}
