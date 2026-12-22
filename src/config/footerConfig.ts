import type { FooterConfig } from "../types/footerConfig";

export const footerConfig: FooterConfig = {
	// 是否启用Footer HTML注入功能
	enable: true,
	records: [
		{ label: "桂ICP备2025069002号-1", url: "https://beian.miit.gov.cn/" },
		{ label: "浙公网安备33080202000712号", url: "https://beian.mps.gov.cn/" },
		{ label: "萌ICP备20257776号", url: "https://icp.gov.moe/?keyword=20257776" },
	],
};

// 直接编辑 config/FooterConfig.html 文件来添加备案号等自定义内容
