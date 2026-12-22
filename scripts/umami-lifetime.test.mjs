import assert from "node:assert/strict";
import test from "node:test";
import {
	createEmptyLedger,
	getBeijingDayRange,
	readDailyPageviews,
	readPublicUmamiConfig,
	selectVisitorSyncDays,
	shiftDayKey,
	toBeijingDayKey,
	upsertDailySeries,
	validateLedger,
} from "./umami-lifetime.mjs";

const websiteId = "test-website";

test("Uses Beijing calendar days, including UTC date boundaries", () => {
	assert.equal(toBeijingDayKey("2026-12-21T15:59:59.000Z"), "2026-12-21");
	assert.equal(toBeijingDayKey("2026-12-21T16:00:00.000Z"), "2026-12-22");
	assert.equal(
		toBeijingDayKey(Date.parse("2026-12-21T16:30:00.000Z")),
		"2026-12-22",
	);
	assert.equal(toBeijingDayKey("2026-12-22"), "2026-12-22");
	assert.equal(toBeijingDayKey("not-a-date"), null);
});

test("Builds fixed-offset Beijing day bounds", () => {
	const day = new Date("2026-12-21T16:30:00.000Z").getTime();
	const todayKey = toBeijingDayKey(day);
	assert.equal(todayKey, "2026-12-22");
	const range = getBeijingDayRange(todayKey);
	assert.equal(range.startAt, Date.parse("2026-12-21T16:00:00.000Z"));
	assert.equal(range.endAt, Date.parse("2026-12-22T15:59:59.999Z"));
	assert.ok(day > range.startAt && day < range.endAt);
	assert.equal(shiftDayKey("2026-03-01", -1), "2026-02-28");
});

test("Upserts daily values without double counting and preserves older days", () => {
	const ledger = createEmptyLedger(websiteId);
	const payload = {
		pageviews: [
			{ x: "2026-12-20", y: 20 },
			{ x: "2026-12-21", y: 30 },
		],
	};
	const first = upsertDailySeries(
		ledger,
		payload,
		new Map([
			["2026-12-20", 8],
			["2026-12-21", 12],
		]),
		"2026-12-21T15:00:00.000Z",
	);
	assert.deepEqual(first.totals, { visitors: 20, pageviews: 50 });
	assert.deepEqual(first.latestDayCounts, { visitors: 12, pageviews: 30 });
	const second = upsertDailySeries(
		first,
		{ pageviews: [{ x: "2026-12-21", y: 42 }] },
		new Map([["2026-12-21", 15]]),
		"2026-12-21T16:00:00.000Z",
	);
	assert.deepEqual(second.days["2026-12-20"], { visitors: 8, pageviews: 20 });
	assert.deepEqual(second.days["2026-12-21"], { visitors: 15, pageviews: 42 });
	assert.deepEqual(second.totals, { visitors: 23, pageviews: 62 });
	assert.equal(Object.keys(second.days).length, 2);
});

test("Backfills missing days and refreshes only recent days", () => {
	const ledger = createEmptyLedger(websiteId);
	ledger.days["2026-12-18"] = { visitors: 1, pageviews: 2 };
	ledger.days["2026-12-19"] = { visitors: 3, pageviews: 4 };
	const payload = {
		pageviews: [
			"2026-12-18",
			"2026-12-19",
			"2026-12-20",
			"2026-12-21",
			"2026-12-22",
		].map((day, index) => ({
			x: day,
			y: index + 1,
		})),
	};
	const pageviews = readDailyPageviews(payload);
	assert.equal(pageviews.get("2026-12-22"), 5);
	assert.deepEqual(selectVisitorSyncDays(pageviews, ledger, "2026-12-22"), [
		"2026-12-20",
		"2026-12-21",
		"2026-12-22",
	]);
});

test("Validates ledger ownership and rejects malformed API data", () => {
	const ledger = createEmptyLedger(websiteId);
	const copies = validateLedger(JSON.parse(JSON.stringify(ledger)), websiteId);
	assert.deepEqual(copies.totals, { visitors: 0, pageviews: 0 });
	assert.throws(
		() => validateLedger(ledger, "other"),
		/different Umami website/u,
	);
	assert.throws(() => readDailyPageviews({ sessions: [] }), /pageviews array/u);
	assert.throws(
		() => readDailyPageviews({ pageviews: [{ x: "bad", y: 1 }] }),
		/invalid timestamp/u,
	);
});

test("Reads only the public Umami identifiers from configuration", () => {
	const config = readPublicUmamiConfig(
		`websiteId: "site-123", shareId: 'share-456', shareApiBase: "https://example.test/analytics/us", scriptUrl: "ignored"`,
	);
	assert.deepEqual(config, {
		websiteId: "site-123",
		shareId: "share-456",
		shareApiBase: "https://example.test/analytics/us",
	});
	assert.throws(() => readPublicUmamiConfig(`websiteId: "only"`), /required/u);
});
