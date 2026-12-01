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
