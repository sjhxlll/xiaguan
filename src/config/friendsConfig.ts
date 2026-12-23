import type { FriendLink, FriendsPageConfig } from "../types/friendsConfig";

export const friendsPageConfig: FriendsPageConfig = {
	title: "友链",
	description: "这里收录了陪伴旧博客一路走来的朋友们。",
	showCustomContent: true,
	showComment: true,
	randomizeSort: false,
};

export const friendsProjects: FriendLink[] = [];
// 从 cute-blog/src/friends_data.ts 迁移，保持旧站的展示顺序。
// 旧站的「关系」标签对应新主题的 tags；「一句话故事」保存在 recommendationReason。
export const friendsConfig: FriendLink[] = [
	{
		title: "Astro",
		imgurl: "https://avatars.githubusercontent.com/u/44914786?s=48&v=4",
		desc: "The web framework for content-driven websites. ⭐️ ",
		siteurl: "https://github.com/withastro/astro",
		tags: ["技术基石"],
		recommendationReason: "一切的开始，依旧独树一帜",
		weight: 60,
		enabled: true,
	},
	{
		title: "fuwari",
		imgurl: "https://cdn.jsdelivr.net/gh/sjhxlll/fuwari-img@master/friends/demo-avatar.CxcI0ivM_1nbuVe.webp",
		desc: "基于 Astro 开发的静态博客模板. ⭐️",
		siteurl: "https://github.com/saicaca/fuwari",
		tags: ["模板"],
		recommendationReason: "眼前一亮，但是看其他的也眼前一亮",
		weight: 50,
		enabled: true,
	},
	{
		title: "TomyJan",
		imgurl: "https://public-cdn.tomys.top/head.png",
		desc: "想了解的博主之一！",
		siteurl: "https://blog.tomys.top",
		tags: ["契机"],
		recommendationReason: "“最开始的.top、alist认识契机...”",
		weight: 40,
		enabled: true,
	},
	{
		title: "朽丘秋雨",
		imgurl: "https://cdn.jsdelivr.net/gh/sjhxlll/fuwari-img@master/2025-08-23/xiaoke-png.webp",
		desc: "公益cdn(已关站)，好人",
		siteurl: "https://koxiuqiu.cn",
		tags: ["友人"],
		recommendationReason: "“一定会和喜欢的人在夏日夜晚牵手慢步”",
		weight: 30,
		enabled: true,
	},
	{
		title: "青序栈",
		imgurl: "https://www.qixz.cn/favicon.svg",
		desc: "青序成栈·向简而生",
		siteurl: "https://www.qixz.cn/",
		tags: ["雾备友人"],
		recommendationReason: "青序成栈·向简而生",
		weight: 20,
		enabled: true,
	},
	{
		title: "jsishsjsj的生活随笔",
		imgurl: "https://cdn.nodeimage.com/i/KQRBXuv26AANiJtGd6hyo4LDyw31tN9h.webp",
		desc: "一只小南梁的博客",
		siteurl: "https://xiao.nanniang.de",
		tags: ["友人"],
		recommendationReason: "腿好看喵",
		weight: 10,
		enabled: true,
	},
	{
		title: "朝朝听雨",
		imgurl: "https://rainzt.cn/zzty.gif?v=20261130",
		desc: "物物而不物于物，念念而不念于念",
		siteurl: "https://rainzt.cn/",
		tags: ["友人"],
		recommendationReason: "copy中",
		weight: 10,
		enabled: true,
	},
];

export const getEnabledFriends = (): FriendLink[] => {
	const friends = friendsConfig.filter((friend) => friend.enabled);
	return friendsPageConfig.randomizeSort
		? friends.sort(() => Math.random() - 0.5)
		: friends.sort((a, b) => b.weight - a.weight);
};
