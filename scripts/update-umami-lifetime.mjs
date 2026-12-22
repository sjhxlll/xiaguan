#!/usr/bin/env node
/**
 * 将 Umami 公开日序列同步到站内累计账本。
 * 不保存分享 token 或 API Key；只需运行 `pnpm stats:sync`。
 */
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
	createEmptyLedger,
	getBeijingDayRange,
	LIFETIME_LOOKBACK_DAYS,
	readDailyPageviews,
	readPublicUmamiConfig,
	selectVisitorSyncDays,
	toBeijingDayKey,
	upsertDailySeries,
	validateLedger,
} from "./umami-lifetime.mjs";

const projectRoot = path.resolve(
	path.dirname(fileURLToPath(import.meta.url)),
	"..",
);
const configPath = path.join(projectRoot, "src/config/analyticsConfig.ts");
const ledgerPath = path.join(projectRoot, "src/data/umami-lifetime.json");
const DAY_MS = 24 * 60 * 60 * 1000;
const VISITOR_FETCH_CONCURRENCY = 4;
const args = new Set(process.argv.slice(2));

if (args.has("--help")) {
	console.log(
		"用法: pnpm stats:sync\n将最近 185 天的公开 Umami 日序列合并到 src/data/umami-lifetime.json。不修改 Umami 原始数据。",
	);
	process.exit(0);
}

async function fetchJson(url, options = {}) {
	const response = await fetch(url, {
		...options,
		headers: { accept: "application/json", ...options.headers },
		signal: AbortSignal.timeout(30_000),
	});
	if (!response.ok)
		throw new Error(
			`Umami 请求失败：HTTP ${response.status} (${new URL(url).pathname})`,
		);
	// 公开统计接口在没有数据时可能返回 204，由调用方按对应的空结果处理。
	if (response.status === 204) return null;
	return response.json();
}

async function readLedger(websiteId) {
	try {
		const existing = JSON.parse(await readFile(ledgerPath, "utf8"));
		return validateLedger(existing, websiteId);
	} catch (error) {
		if (error?.code === "ENOENT") return createEmptyLedger(websiteId);
		throw error;
	}
}

async function main() {
	const config = readPublicUmamiConfig(await readFile(configPath, "utf8"));
	const base = config.shareApiBase.replace(/\/+$/u, "");
	const encodedShareId = encodeURIComponent(config.shareId);
	const share = await fetchJson(`${base}/api/share/${encodedShareId}`);
	if (!share?.token || share.websiteId !== config.websiteId) {
		throw new Error("Umami 分享信息与 analyticsConfig.ts 的 websiteId 不一致");
	}
	const now = new Date();
	const url = new URL(
		`${base}/api/websites/${encodeURIComponent(config.websiteId)}/pageviews`,
	);
	url.searchParams.set(
		"startAt",
		String(now.getTime() - LIFETIME_LOOKBACK_DAYS * DAY_MS),
	);
	url.searchParams.set("endAt", String(now.getTime()));
	url.searchParams.set("unit", "day");
	url.searchParams.set("timezone", "Asia/Shanghai");
	const payload = (await fetchJson(url, {
		headers: {
			"x-umami-share-token": share.token,
			"x-umami-share-context": "1",
		},
	})) ?? { pageviews: [] };
	const previous = await readLedger(config.websiteId);
	const pageviewsByDay = readDailyPageviews(payload);
	const todayDay = toBeijingDayKey(now.getTime());
	if (!todayDay) throw new Error("无法计算北京时间的当前日期");
	const visitorDays = selectVisitorSyncDays(pageviewsByDay, previous, todayDay);

	// /pageviews 的 sessions 是访问次数，不是独立访客；访客数必须逐日读取 /stats。
	const visitorsByDay = new Map();
	const sharedHeaders = {
		"x-umami-share-token": share.token,
		"x-umami-share-context": "1",
	};
	let cursor = 0;
	async function worker() {
		while (cursor < visitorDays.length) {
			const day = visitorDays[cursor++];
			const { startAt, endAt } = getBeijingDayRange(day);
			const statsUrl = new URL(
				`${base}/api/websites/${encodeURIComponent(config.websiteId)}/stats`,
			);
			statsUrl.searchParams.set("startAt", String(startAt));
			statsUrl.searchParams.set(
				"endAt",
				String(Math.min(endAt, now.getTime())),
			);
			const stats = (await fetchJson(statsUrl, { headers: sharedHeaders })) ?? {
				visitors: 0,
			};
			if (!Number.isFinite(Number(stats?.visitors))) {
				throw new Error(`Umami 的 ${day} 日统计缺少 visitors`);
			}
			visitorsByDay.set(day, Number(stats.visitors));
		}
	}
	await Promise.all(
		Array.from(
			{ length: Math.min(VISITOR_FETCH_CONCURRENCY, visitorDays.length) },
			() => worker(),
		),
	);
	const next = upsertDailySeries(
		previous,
		payload,
		visitorsByDay,
		now.toISOString(),
	);
	if (args.has("--dry-run")) {
		console.log(JSON.stringify(next, null, 2));
		return;
	}
	await mkdir(path.dirname(ledgerPath), { recursive: true });
	const temporaryPath = `${ledgerPath}.tmp`;
	await writeFile(temporaryPath, `${JSON.stringify(next, null, 2)}\n`, "utf8");
	await rename(temporaryPath, ledgerPath);
	console.log(
		`Umami 累计账本已同步：${Object.keys(next.days).length} 个自然日，${next.totals.pageviews} 次浏览，${next.totals.visitors} 位日访客（按日去重累加）；本次更新 ${visitorDays.length} 天的访客数。`,
	);
}

try {
	await main();
} catch (error) {
	console.error(
		`累计账本同步失败：${error instanceof Error ? error.message : String(error)}`,
	);
	process.exitCode = 1;
}
