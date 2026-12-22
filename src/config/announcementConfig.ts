import type { AnnouncementConfig } from "../types/announcementConfig";

// 不使用模板的欢迎公告。保留空配置，之后可以直接在这里填写自己的公告。
export const announcementConfig: AnnouncementConfig = {
	title: "",
	content: "",
	closable: false,
	links: [],
};
