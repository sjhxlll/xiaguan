/**
 * Umami Cloud 免费版只保留最近六个月的明细。
 * 这里把公开日序列合并进站内账本；访客按“每个自然日去重后求和”累计。
 * 本模块只包含纯函数，便于测试，不直接读写文件或访问网络。
 */

export const LIFETIME_SCHEMA_VERSION = 1;
export const LIFETIME_TIME_ZONE = "Asia/Shanghai";
export const LIFETIME_LOOKBACK_DAYS = 185;
export const LIFETIME_REFRESH_DAYS = 3;

const dayFormatter = new Intl.DateTimeFormat("en-CA", {
	timeZone: LIFETIME_TIME_ZONE,
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
});
const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/u;

function toCount(value) {
	const number = Number(value);
	return Number.isFinite(number) ? Math.max(0, Math.floor(number)) : 0;
}

function isRecord(value) {
	return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** 将 Umami 的日期桶（毫秒时间戳或日期字符串）换算为北京时间自然日。 */
export function toBeijingDayKey(value) {
	let date;
	if (
		typeof value === "number" ||
		(typeof value === "string" && /^\d{10,13}$/u.test(value.trim()))
	) {
		const numeric = Number(value);
		if (!Number.isFinite(numeric)) return null;
		date = new Date(numeric < 100_000_000_000 ? numeric * 1000 : numeric);
	} else if (typeof value === "string") {
		// Umami 的日桶通常是 YYYY-MM-DD；直接保留该日历日，避免再次时区换算。
		const text = value.trim();
		if (DAY_KEY_PATTERN.test(text)) return text;
		date = new Date(text);
	} else {
		return null;
	}
	if (!Number.isFinite(date.getTime())) return null;
	const parts = Object.fromEntries(
		dayFormatter.formatToParts(date).map((part) => [part.type, part.value]),
	);
	if (!parts.year || !parts.month || !parts.day) return null;
	return `${parts.year}-${parts.month}-${parts.day}`;
}

export function createEmptyLedger(websiteId) {
	return {
		schemaVersion: LIFETIME_SCHEMA_VERSION,
		websiteId,
		timezone: LIFETIME_TIME_ZONE,
		lastSyncedAt: "",
		latestDay: "",
		latestDayCounts: { visitors: 0, pageviews: 0 },
		totals: { visitors: 0, pageviews: 0 },
		days: {},
	};
}

/** 北京时间的某一天（无夏令时）；返回 UTC 毫秒时间戳，供 /stats 按日查询。 */
export function getBeijingDayRange(day) {
	if (!DAY_KEY_PATTERN.test(day))
		throw new Error(`Invalid Beijing day: ${day}`);
	const [year, month, date] = day.split("-").map(Number);
	const offset = 8 * 60 * 60 * 1000;
	return {
		startAt: Date.UTC(year, month - 1, date) - offset,
		endAt: Date.UTC(year, month - 1, date + 1) - offset - 1,
	};
}

export function shiftDayKey(day, delta) {
	const [year, month, date] = day.split("-").map(Number);
	const shifted = new Date(Date.UTC(year, month - 1, date + delta));
	return shifted.toISOString().slice(0, 10);
}

/** 从 /pageviews 中提取自然日 → 浏览量。 */
export function readDailyPageviews(payload) {
	if (!isRecord(payload) || !Array.isArray(payload.pageviews)) {
		throw new Error("Umami daily response is missing its pageviews array");
	}
	const pageviews = new Map();
	for (const row of payload.pageviews) {
		if (!isRecord(row))
			throw new Error("Umami daily response contains an invalid row");
		const day = toBeijingDayKey(row.x);
		if (!day)
			throw new Error(
				`Umami daily response contains an invalid timestamp: ${String(row.x)}`,
			);
		pageviews.set(day, toCount(row.y));
	}
	return pageviews;
}

/** 补抓缺失日期，并刷新最近三天（允许当天是尚未结束的部分数据）。 */
export function selectVisitorSyncDays(pageviewsByDay, ledger, todayDay) {
	const recentCutoff = shiftDayKey(todayDay, -(LIFETIME_REFRESH_DAYS - 1));
	return [...pageviewsByDay.keys()]
		.filter((day) => !ledger.days[day] || day >= recentCutoff)
		.sort();
}

/** 校验已落盘的账本；损坏或混入其他网站的数据时拒绝继续，不静默丢历史。 */
export function validateLedger(value, websiteId) {
	if (!isRecord(value)) throw new Error("Lifetime ledger is not a JSON object");
	if (value.schemaVersion !== LIFETIME_SCHEMA_VERSION)
		throw new Error("Unsupported lifetime ledger schema");
	if (value.websiteId !== websiteId)
		throw new Error("Lifetime ledger belongs to a different Umami website");
	if (value.timezone !== LIFETIME_TIME_ZONE)
		throw new Error("Unexpected lifetime ledger timezone");
	if (!isRecord(value.days)) throw new Error("Lifetime ledger has no days map");
	const days = {};
	for (const [day, counts] of Object.entries(value.days)) {
		if (!DAY_KEY_PATTERN.test(day) || !isRecord(counts))
			throw new Error(`Invalid lifetime ledger day: ${day}`);
		days[day] = {
			visitors: toCount(counts.visitors),
			pageviews: toCount(counts.pageviews),
		};
	}
	return {
		...createEmptyLedger(websiteId),
		lastSyncedAt:
			typeof value.lastSyncedAt === "string" ? value.lastSyncedAt : "",
		days,
	};
}

/**
 * 合并 /pageviews（浏览量）和指定日期的 /stats（访客数）。
 * 同一天重复同步会替换当日值，不会重复相加；未提供访客数的旧日期保留原值。
 */
export function upsertDailySeries(ledger, payload, visitorsByDay, syncedAt) {
	const pageviewsByDay = readDailyPageviews(payload);
	const days = { ...ledger.days };
	for (const [day, pageviews] of pageviewsByDay) {
		const visitors = visitorsByDay.has(day)
			? toCount(visitorsByDay.get(day))
			: toCount(days[day]?.visitors);
		days[day] = { visitors, pageviews };
	}
	const rows = Object.entries(days).sort(([left], [right]) =>
		left.localeCompare(right),
	);
	const cleanDays = Object.fromEntries(rows);
	const totals = { visitors: 0, pageviews: 0 };
	let latestDay = "";
	let latestDayCounts = { visitors: 0, pageviews: 0 };
	for (const [day, counts] of rows) {
		totals.visitors += counts.visitors;
		totals.pageviews += counts.pageviews;
		latestDay = day;
		latestDayCounts = { ...counts };
	}
	return {
		...createEmptyLedger(ledger.websiteId),
		lastSyncedAt: syncedAt,
		latestDay,
		latestDayCounts,
		totals,
		days: cleanDays,
	};
}

/** 解析站点配置里的非敏感公开参数（网站 ID、分享 ID 和区域 API 基址）。 */
export function readPublicUmamiConfig(source) {
	const read = (name) =>
		source.match(new RegExp(`\\b${name}:\\s*["']([^"']+)["']`, "u"))?.[1] || "";
	const config = {
		websiteId: read("websiteId"),
		shareId: read("shareId"),
		shareApiBase: read("shareApiBase"),
	};
	if (!config.websiteId || !config.shareId || !config.shareApiBase) {
		throw new Error(
			"Umami websiteId, shareId and shareApiBase are required for lifetime synchronization",
		);
	}
	return config;
}
