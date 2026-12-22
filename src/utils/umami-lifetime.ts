import ledger from "@/data/umami-lifetime.json";

export interface UmamiLifetimeStats {
	enabled: boolean;
	visitors: number;
	pageviews: number;
	latestDay: string;
	latestDayVisitors: number;
	latestDayPageviews: number;
}

interface LedgerDay {
	visitors?: number;
	pageviews?: number;
}

interface LifetimeLedger {
	schemaVersion?: number;
	websiteId?: string;
	timezone?: string;
	days?: Record<string, LedgerDay>;
}

const DAY_KEY_PATTERN = /^\d{4}-\d{2}-\d{2}$/u;
const EMPTY_STATS: UmamiLifetimeStats = {
	enabled: false,
	visitors: 0,
	pageviews: 0,
	latestDay: "",
	latestDayVisitors: 0,
	latestDayPageviews: 0,
};

function toCount(value: unknown): number {
	const count = Number(value);
	return Number.isFinite(count) ? Math.max(0, Math.floor(count)) : 0;
}

/**
 * 从随仓库保存的日账本汇总累计值；只信任与当前 Umami 网站匹配的账本。
 * 最近一个已记录日可能只包含当天部分数据，客户端会减去该日快照再叠加实时当日值。
 */
export function getUmamiLifetimeStats(websiteId?: string): UmamiLifetimeStats {
	const data = ledger as unknown as LifetimeLedger;
	if (
		!websiteId ||
		data.schemaVersion !== 1 ||
		data.websiteId !== websiteId ||
		data.timezone !== "Asia/Shanghai"
	) {
		return { ...EMPTY_STATS };
	}
	if (!data.days || typeof data.days !== "object") return { ...EMPTY_STATS };
	let visitors = 0;
	let pageviews = 0;
	let latestDay = "";
	for (const [day, counts] of Object.entries(data.days)) {
		if (!DAY_KEY_PATTERN.test(day) || !counts || typeof counts !== "object")
			continue;
		const dayVisitors = toCount(counts.visitors);
		const dayPageviews = toCount(counts.pageviews);
		visitors += dayVisitors;
		pageviews += dayPageviews;
		if (day > latestDay) latestDay = day;
	}
	const latest = latestDay ? data.days[latestDay] : undefined;
	return {
		enabled: true,
		visitors,
		pageviews,
		latestDay,
		latestDayVisitors: toCount(latest?.visitors),
		latestDayPageviews: toCount(latest?.pageviews),
	};
}
