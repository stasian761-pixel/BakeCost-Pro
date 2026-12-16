import type {
	CreateForumTopicParams,
	ForumTopicResult,
	TelegramBotTransport,
	TelegramSendMessageParams,
	TelegramSendPhotoParams,
	TelegramUpdate,
	TelegramUser,
} from "./bot-types.js";

interface TelegramApiResponse<T> {
	ok: boolean;
	result?: T;
	description?: string;
}

export class TelegramHttpClient implements TelegramBotTransport {
	private readonly baseUrl: string;

	constructor(botToken: string, apiBaseUrl = "https://api.telegram.org") {
		if (!botToken.trim()) {
			throw new Error("TELEGRAM_BOT_TOKEN is required");
		}
		const cleanBaseUrl =
			apiBaseUrl.trim().replace(/\/+$/, "") || "https://api.telegram.org";
		this.baseUrl = `${cleanBaseUrl}/bot${botToken.trim()}`;
	}

	private async request<T>(method: string, payload?: unknown): Promise<T> {
		const response = await fetch(`${this.baseUrl}/${method}`, {
			method: payload ? "POST" : "GET",
			headers: payload ? { "Content-Type": "application/json" } : undefined,
			body: payload ? JSON.stringify(payload) : undefined,
		});

		const data = (await response.json()) as TelegramApiResponse<T>;
		if (!response.ok || !data.ok || data.result === undefined) {
			throw new Error(
				`Telegram API ${method} failed (${response.status}): ${data.description ?? "Unknown error"}`,
			);
		}
		return data.result;
	}

	async getMe(): Promise<TelegramUser> {
		return this.request<TelegramUser>("getMe");
	}

	async sendMessage(params: TelegramSendMessageParams): Promise<void> {
		await this.request("sendMessage", params);
	}

	async sendPhoto(params: TelegramSendPhotoParams): Promise<void> {
		await this.request("sendPhoto", params);
	}

	async answerCallbackQuery(
		callbackQueryId: string,
		text?: string,
	): Promise<void> {
		await this.request("answerCallbackQuery", {
			callback_query_id: callbackQueryId,
			text,
		});
	}

	async createForumTopic(
		params: CreateForumTopicParams,
	): Promise<ForumTopicResult> {
		return this.request<ForumTopicResult>("createForumTopic", params);
	}

	async getUpdates(
		offset: number,
		timeoutSeconds = 25,
	): Promise<TelegramUpdate[]> {
		return this.request<TelegramUpdate[]>("getUpdates", {
			offset,
			timeout: timeoutSeconds,
			allowed_updates: ["message", "callback_query"],
		});
	}

	async setMyCommands(): Promise<void> {
		await this.request("setMyCommands", {
			commands: [
				{
					command: "start",
					description: "Открыть главное меню (Пожелание и Инструкция)",
				},
				{
					command: "alpha",
					description: "Подать заявку в закрытый альфа-тест (15 мест)",
				},
				{
					command: "myid",
					description: "Узнать Chat ID текущего чата или группы",
				},
			],
		});
	}
}
