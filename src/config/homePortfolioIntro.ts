/**
 * 首页开屏动画的访客偏好设置。
 *
 * 这些值只保存在访客自己的浏览器里，不会改变站点构建配置；这样每个人
 * 都可以选择是否播放开屏动画，以及自己喜欢的角色。
 */
export const homePortfolioIntroSettings = {
	enabledStorageKey: "rainzt.home-portfolio-intro-enabled.v1",
	characterStorageKey: "rainzt.home-portfolio-intro-character.v1",
	topBannerStorageKey: "rainzt.home-portfolio-intro-top-banner.v1",
	bottomBannerStorageKey: "rainzt.home-portfolio-intro-bottom-banner.v1",
	defaultEnabled: true,
	defaultCharacterId: "character-03",
	defaultTopBannerId: "starlit",
	defaultBottomBannerId: "candlelit",
	defaultMobileTopBannerId: "starlit",
	defaultMobileBottomBannerId: "candlelit",
	banners: {
		desktop: {
			top: [
				{
					id: "starlit",
					label: "月下星夜",
					src: "/assets/images/home-truncated/intro-banner-top-wuthering.webp",
				},
			],
			bottom: [
				{
					id: "candlelit",
					label: "古堡烛夜",
					src: "/assets/images/home-truncated/intro-banner-bottom-wuthering.webp",
				},
				{
					id: "eighth",
					label: "八周年生日",
					src: "/assets/images/home-truncated/b-3.webp",
				},
			],
		},
		mobile: {
			top: [
				{
					id: "starlit",
					label: "月下星夜",
					src: "/assets/images/home-truncated/intro-banner-mobile-top-wuthering.webp",
				},
			],
			bottom: [
				{
					id: "candlelit",
					label: "古堡烛夜",
					src: "/assets/images/home-truncated/intro-banner-mobile-bottom-wuthering.webp",
				},
			],
		},
	},
	characters: [
		{
			id: "character-01",
			label: "园丁",
			src: "/assets/images/home-truncated/character-01.webp",
			thumbnail: "/assets/images/home-truncated/character-01.webp",
		},
		{
			id: "character-02",
			label: "祭司",
			src: "/assets/images/home-truncated/character-02.webp",
			thumbnail: "/assets/images/home-truncated/character-02.webp",
		},
		{
			id: "character-03",
			label: "红夫人（默认）",
			src: "/assets/images/home-truncated/character-03.webp",
			thumbnail: "/assets/images/home-truncated/character-03.webp",
		},
		{
			id: "character-04",
			label: "调香师",
			src: "/assets/images/home-truncated/character-04.webp",
			thumbnail: "/assets/images/home-truncated/character-04.webp",
		},
		{
			id: "character-05",
			label: "医生",
			src: "/assets/images/home-truncated/b-1.webp",
			thumbnail: "/assets/images/home-truncated/b-1.webp",
		},
	],
} as const;

export type HomePortfolioIntroCharacter =
	(typeof homePortfolioIntroSettings.characters)[number];

export const homePortfolioIntroCharacterIds: readonly string[] =
	homePortfolioIntroSettings.characters.map((character) => character.id);
