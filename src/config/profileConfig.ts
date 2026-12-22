import type { ProfileConfig } from "../types/profileConfig";

export const profileConfig: ProfileConfig = {
	avatar: "/assets/touxiang.png",
	name: "xagunel",
	bio: "时矫首而遐观",
	links: [
		{
			name: "Twitter",
			// 旧主题使用 fa6-brands；新主题内置的是 fa7-brands。
			icon: "fa7-brands:x-twitter",
			url: "https://x.com",
		},
		{
			name: "Steam",
			icon: "fa7-brands:steam",
			url: "https://steamcommunity.com/id/sjxlll/",
		},
		{
			name: "GitHub",
			icon: "fa7-brands:github",
			url: "https://github.com/sjhxlll",
		},
	],
};
