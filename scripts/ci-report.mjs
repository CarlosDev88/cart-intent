import {
    existsSync,
    mkdirSync,
    readFileSync,
    writeFileSync,
    appendFileSync,
} from "node:fs";
import { join } from "node:path";
import { stripVTControlCharacters } from "node:util";

const scope = process.argv[2];

const titles = {
    frontend: "Frontend CI",
    backend: "Backend CI",
    e2e: "E2E & Accessibility CI",
};

const icons = {
    success: "✅",
    failure: "❌",
    skipped: "⏭️",
    cancelled: "⚪",
    warning: "⚠️",
};

if (!Object.hasOwn(titles, scope)) {
    throw new Error("Invalid CI report scope");
}

const reportDir = join(".ci-report", scope);
const checks = JSON.parse(process.env.CI_CHECKS ?? "[]");

mkdirSync(reportDir, { recursive: true });

function readReport(filename) {
    if (!filename) return null;

    const path = join(reportDir, filename);

    if (!existsSync(path)) return null;

    try {
        return JSON.parse(readFileSync(path, "utf8"));
    } catch {
        return null;
    }
}

function escapeHtml(value) {
    return stripVTControlCharacters(String(value ?? ""))
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
}

function escapeCell(value) {
    return escapeHtml(value)
        .replaceAll("|", "&#124;")
        .replace(/\r?\n/g, " ");
}

function parseVitest(report) {
    return (report.testResults ?? []).flatMap((suite) =>
        (suite.assertionResults ?? []).map((test) => ({
            name: test.fullName || test.title,
            status:
                test.status === "passed"
                    ? "success"
                    : test.status === "failed"
                        ? "failure"
                        : "skipped",
            error: (test.failureMessages ?? []).join("\n"),
        })),
    );
}

function parsePlaywright(report) {
    const tests = [];

    function visit(suite) {
        for (const spec of suite.specs ?? []) {
            for (const test of spec.tests ?? []) {
                tests.push({
                    name: `[${test.projectName ?? "browser"}] ${spec.title}`,
                    status:
                        test.status === "expected"
                            ? "success"
                            : test.status === "unexpected"
                                ? "failure"
                                : test.status === "flaky"
                                    ? "warning"
                                    : "skipped",
                    error: (test.results ?? [])
                        .flatMap((result) => result.errors ?? [])
                        .map((error) => error.message ?? String(error))
                        .join("\n"),
                });
            }
        }

        for (const child of suite.suites ?? []) {
            visit(child);
        }
    }

    for (const suite of report.suites ?? []) {
        visit(suite);
    }

    return tests;
}

function summarizeTests(tests) {
    const count = (status) =>
        tests.filter((test) => test.status === status).length;

    return [
        `${count("success")} passed`,
        `${count("failure")} failed`,
        `${count("skipped")} skipped`,
        `${count("warning")} flaky`,
    ].join(" · ");
}

const results = checks.map((check) => {
    const report = readReport(check.report);

    const tests = report
        ? check.format === "playwright"
            ? parsePlaywright(report)
            : parseVitest(report)
        : null;

    return {
        ...check,
        tests,
        detail: tests
            ? summarizeTests(tests)
            : check.status === "success"
                ? "Completed successfully"
                : check.status === "failure"
                    ? "Verification failed — see workflow logs"
                    : "Not executed",
    };
});

const passed = results.filter(
    (result) => result.status === "success",
).length;

const successful =
    results.length > 0 && passed === results.length;

const commit = (
    process.env.CI_COMMIT_SHA ??
    process.env.GITHUB_SHA ??
    "local"
).slice(0, 7);

const runUrl = [
    process.env.GITHUB_SERVER_URL,
    process.env.GITHUB_REPOSITORY,
    "actions/runs",
    process.env.GITHUB_RUN_ID,
].join("/");

const lines = [
    `<!-- ci-report:${scope} -->`,
    `## ${titles[scope]} · ${successful ? "✅" : "❌"} ${passed} of ${results.length} checks passed`,
    "",
    `Commit: \`${commit}\``,
    "",
    ...(process.env.GITHUB_RUN_ID
        ? [`[View workflow execution](${runUrl})`, ""]
        : []),
    "| Verification | Status | Detail |",
    "|---|:---:|---|",
];

for (const result of results) {
    lines.push(
        `| ${escapeCell(result.name)} | ${icons[result.status] ?? "⚪"
        } | ${escapeCell(result.detail)} |`,
    );
}

for (const result of results) {
    if (!result.tests?.length) continue;

    const sorted = [...result.tests].sort(
        (a, b) =>
            Number(b.status === "failure") -
            Number(a.status === "failure"),
    );

    const visible = sorted.slice(0, 100);

    lines.push(
        "",
        `<details><summary>${escapeHtml(result.name)} — Test results</summary>`,
        "",
        "| Test | Status |",
        "|---|:---:|",
    );

    for (const test of visible) {
        lines.push(
            `| ${escapeCell(test.name).slice(0, 300)} | ${icons[test.status] ?? "⚪"
            } |`,
        );
    }

    if (sorted.length > visible.length) {
        lines.push(
            "",
            `${sorted.length - visible.length} additional tests in the report artifact.`,
        );
    }

    const failedTests = sorted
        .filter((test) => test.status === "failure")
        .slice(0, 10);

    for (const test of failedTests) {
        lines.push(
            "",
            `**❌ ${escapeCell(test.name).slice(0, 300)}**`,
            "",
            `<pre>${escapeHtml(test.error || "No error details available").slice(0, 1200)}</pre>`,
        );
    }

    lines.push("", "</details>");
}

const markdown = `${lines.join("\n")}\n`;

writeFileSync(join(reportDir, "report.md"), markdown);

if (process.env.GITHUB_STEP_SUMMARY) {
    appendFileSync(process.env.GITHUB_STEP_SUMMARY, markdown);
}

console.log(`CI report generated: ${reportDir}/report.md`);