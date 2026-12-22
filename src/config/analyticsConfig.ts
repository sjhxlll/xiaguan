import type { AnalyticsConfig } from "../types/analyticsConfig";

export const analyticsConfig: AnalyticsConfig = {
	// Add your own analytics IDs and URLs here when you deploy the site.
	googleAnalyticsId: "",
	microsoftClarityId: "",
	umamiAnalytics: {
		// Umami Cloud：网站 ID 与官方脚本地址。
		// 留空 hostUrl，脚本会直接向 Umami Cloud 上报。
		websiteId: "1fc8a468-c750-47a1-aa80-d21eb413504a",
		scriptUrl: "https://cloud.umami.is/script.js",
		hostUrl: "",
		// 公开只读分享链接：https://cloud.umami.is/share/5Th779kzOPN1TnKM
		// API 跟随 Cloud 的区域路径（/analytics/us），仅使用公开只读 token。
		shareId: "5Th779kzOPN1TnKM",
		shareApiBase: "https://cloud.umami.is/analytics/us",
		historicalStats: {
			visitors: 0,
			pageviews: 0,
		},
		showPageViews: true,
		showSiteStats: true,
		replaysScriptUrl: "",
		trackOutboundLinks: false,
		collectWebVitals: false,
		replays: {
			enabled: false,
			sampleRate: 0,
			maskLevel: "strict",
			maxDuration: 0,
			blockSelector: "",
		},
	},
	la51Analytics: {
		Id: "",
		sdkUrl: "",
		ck: "",
		autoTrack: false,
		hashMode: false,
		screenRecord: false,
	},
};
