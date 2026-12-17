export interface TelegramUser {
	id: number;
	is_bot?: boolean;
	first_name: string;
	last_name?: string;
	username?: string;
}

export interface TelegramChat {
	id: number;
	type: "private" | "group" | "supergroup" | "channel";
	title?: string;
}

export interface TelegramPhotoSize {
	file_id: string;
	file_unique_id: string;
	width: number;
	height: number;
	file_size?: number;
}

export interface TelegramMessage {
	message_id: number;
	message_thread_id?: number;
	from?: TelegramUser;
	chat: TelegramChat;
	date: number;
	text?: string;
	caption?: string;
	photo?: TelegramPhotoSize[];
	document?: { file_id: string };
	voice?: { file_id: string };
	sticker?: { file_id: string };
}

export interface TelegramCallbackQuery {
	id: string;
	from: TelegramUser;
	message?: TelegramMessage;
	data?: string;
}

export interface TelegramUpdate {
	update_id: number;
	message?: TelegramMessage;
	callback_query?: TelegramCallbackQuery;
}

export interface InlineKeyboardButton {
	text: string;
	callback_data?: string;
	web_app?: { url: string };
	url?: string;
}

export interface InlineKeyboardMarkup {
	inline_keyboard: InlineKeyboardButton[][];
}

export interface TelegramSendMessageParams {
	chat_id: number | string;
	message_thread_id?: number;
	text: string;
	reply_markup?: InlineKeyboardMarkup;
}

export interface TelegramSendPhotoParams {
	chat_id: number | string;
	message_thread_id?: number;
	photo: string;
	caption?: string;
	reply_markup?: InlineKeyboardMarkup;
}

export interface CreateForumTopicParams {
	chat_id: number | string;
	name: string;
	icon_color?: number;
}

export interface ForumTopicResult {
	message_thread_id: number;
	name: string;
	icon_color?: number;
}

export interface TelegramBotTransport {
	sendMessage(params: TelegramSendMessageParams): Promise<void>;
	sendPhoto(params: TelegramSendPhotoParams): Promise<void>;
	answerCallbackQuery(callbackQueryId: string, text?: string): Promise<void>;
	createForumTopic(params: CreateForumTopicParams): Promise<ForumTopicResult>;
}

export interface FeedbackRecord {
	createdAt: string;
	chatId: number;
	userThreadId: number | null;
	adminTopicThreadId: number | null;
	username: string;
	firstName: string;
	text: string;
	photoFileId: string | null;
}

export interface ThreadMappingSnapshot {
	userPrivateTopics: Record<string, number>;
	adminTicketTopics: Record<string, number>;
	adminTopicToUserChat: Record<string, number>;
}

export type AlphaKeyStatus = "available" | "assigned" | "revoked";

export type AlphaRewardTier = "founding_chef_pro_3m";

export type AlphaPulseDecision = "active" | "revoked" | "device_mismatch";

export interface AlphaPulseResult {
	status: AlphaPulseDecision;
	rewardTier?: AlphaRewardTier;
	expiresAt?: string;
	graceUnlocked?: boolean;
}

export interface AlphaPulseInput {
	key: string;
	deviceId: string;
	appVersion?: string;
	stats?: {
		dessertsCount?: number;
		ordersCount?: number;
		lastActiveAt?: string;
	};
}

export interface AlphaKeyRecord {
	key: string;
	status: AlphaKeyStatus;
	assignedToChatId?: number;
	assignedUsername?: string;
	assignedFirstName?: string;
	assignedAt?: string;
	deviceId?: string;
	dessertsCount: number;
	ordersCount: number;
	lastActiveAt?: string;
	lastPulseAt?: string;
	proGrantedAt?: string;
	proExpiresAt?: string;
	rewardTier?: AlphaRewardTier;
	revokedAt?: string;
	revokeReason?: string;
}

export type AlphaPlatformChoice = "android" | "iphone";
export type AlphaVolumeChoice = "gte3" | "lt3";
export type AlphaMethodChoice = "notebook" | "excel" | "eyeball" | "other_app";
export type AlphaApplicationDecision =
	| "pending_admin"
	| "approved"
	| "rejected_admin"
	| "rejected_volume"
	| "rejected_rules"
	| "waitlist_ios";

export interface AlphaApplicationRecord {
	chatId: number;
	username: string;
	firstName: string;
	platform: AlphaPlatformChoice;
	weeklyVolume?: AlphaVolumeChoice;
	currentMethod?: AlphaMethodChoice;
	agreedToRules: boolean;
	decision: AlphaApplicationDecision;
	assignedKey?: string;
	adminTopicThreadId?: number | null;
	createdAt: string;
	updatedAt: string;
}

export interface AlphaPoolSnapshot {
	keys: Record<string, AlphaKeyRecord>;
	applications: Record<string, AlphaApplicationRecord>;
	graceUnlocked?: boolean;
}
