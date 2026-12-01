import type {
	FeedbackRecord,
	InlineKeyboardButton,
	InlineKeyboardMarkup,
	TelegramBotTransport,
	TelegramCallbackQuery,
	TelegramMessage,
	TelegramUpdate,
	TelegramUser,
} from "./bot-types.js";
import {
	InMemoryThreadStore,
	type ThreadMappingStore,
} from "./thread-store.js";

export const CALLBACK_FEEDBACK_START = "feedback:start";
export const CALLBACK_MENU_SHOW = "menu:show";
export const CALLBACK_GUIDE_FALLBACK = "guide:fallback";

const TOPIC_COLOR_TERRACOTTA = 16478047;
const TOPIC_COLOR_SAGE = 9367192;

export interface BakeCostBotOptions {
	transport: TelegramBotTransport;
	botUsername?: string;
	miniAppUrl?: string;
	adminChatId?: string | number;
	supportGroupId?: string | number;
	threadStore?: ThreadMappingStore;
	onFeedbackSaved?: (record: FeedbackRecord) => Promise<void> | void;
}

export function isValidHttpsUrl(url?: string): url is string {
	if (!url) return false;
	try {
		const parsed = new URL(url.trim());
		return parsed.protocol === "https:";
	} catch {
		return false;
	}
}

export function buildMainMenuMarkup(miniAppUrl?: string): InlineKeyboardMarkup {
	const feedbackButton: InlineKeyboardButton = {
		text: "1. Оставить пожелание по работе бота",
		callback_data: CALLBACK_FEEDBACK_START,
	};

	const guideButton: InlineKeyboardButton = isValidHttpsUrl(miniAppUrl)
		? {
				text: "2. Инструкция (Мини-приложение)",
				web_app: { url: miniAppUrl.trim() },
			}
		: {
				text: "2. Инструкция",
				callback_data: CALLBACK_GUIDE_FALLBACK,
			};

	return {
		inline_keyboard: [[feedbackButton], [guideButton]],
	};
}

function buildFeedbackWelcomeText(): string {
	return [
		"💬 Чат для ваших пожеланий открыт!",
		"",
		"Напишите, что хотелось бы улучшить или спросить:",
		"• Можно отправить просто текст",
		"• Можно прикрепить фото/скриншот с текстовой подписью",
		"",
		"⚠️ Важно: одно фото без текста отправить нельзя — добавьте хотя бы пару слов комментария.",
	].join("\n");
}

function formatAdminTicketTitle(
	from: TelegramUser | undefined,
	chatId: number,
): string {
	const name = from?.first_name?.trim() || "Кондитер";
	const username = from?.username ? `@${from.username}` : `id${chatId}`;
	return `🍰 ${name} (${username})`.slice(0, 128);
}

export class BakeCostFeedbackBot {
	private readonly transport: TelegramBotTransport;
	private readonly botUsername: string;
	private readonly miniAppUrl?: string;
	private readonly adminChatId?: string;
	private readonly supportGroupId?: string;
	private readonly threadStore: ThreadMappingStore;
	private readonly onFeedbackSaved?: (
		record: FeedbackRecord,
	) => Promise<void> | void;
	private readonly awaitingFeedbackChats = new Set<number>();

	constructor(options: BakeCostBotOptions) {
		this.transport = options.transport;
		this.botUsername =
			options.botUsername?.replace(/^@/, "").trim() || "Bake_inform_bot";
		this.miniAppUrl = options.miniAppUrl?.trim() || undefined;
		this.adminChatId =
			options.adminChatId !== undefined &&
			String(options.adminChatId).trim() !== ""
				? String(options.adminChatId).trim()
				: undefined;
		this.supportGroupId =
			options.supportGroupId !== undefined &&
			String(options.supportGroupId).trim() !== ""
				? String(options.supportGroupId).trim()
				: undefined;
		this.threadStore = options.threadStore ?? new InMemoryThreadStore();
		this.onFeedbackSaved = options.onFeedbackSaved;
	}

	public isAwaitingFeedback(chatId: number): boolean {
		return this.awaitingFeedbackChats.has(chatId);
	}

	async handleUpdate(update: TelegramUpdate): Promise<void> {
		if (update.callback_query) {
			await this.handleCallbackQuery(update.callback_query);
			return;
		}

		if (update.message) {
			await this.handleMessage(update.message);
		}
	}

	private async sendMainMenu(chatId: number): Promise<void> {
		this.awaitingFeedbackChats.delete(chatId);
		await this.transport.sendMessage({
			chat_id: chatId,
			text: [
				"Привет! Это помощник BakeCost Pro 🍰",
				"",
				"Выберите нужный пункт меню:",
				"1️⃣ Оставить пожелание по работе бота и приложения",
				"2️⃣ Инструкция — коротко и просто, как всё работает",
			].join("\n"),
			reply_markup: buildMainMenuMarkup(this.miniAppUrl),
		});
	}

	/**
	 * Пытается создать (или переиспользовать) отдельную ветку-чат внутри диалога пользователя (Threaded Mode).
	 * Если Threaded Mode ещё не включён в @BotFather — мягко переходит в обычный режим чата без сбоя.
	 */
	private async enterFeedbackChatMode(chatId: number): Promise<void> {
		this.awaitingFeedbackChats.add(chatId);

		const existingThreadId = this.threadStore.getUserPrivateTopic(chatId);
		let userThreadId = existingThreadId;

		if (!userThreadId) {
			try {
				const topic = await this.transport.createForumTopic({
					chat_id: chatId,
					name: "💬 Пожелания BakeCost Pro",
					icon_color: TOPIC_COLOR_TERRACOTTA,
				});
				userThreadId = topic.message_thread_id;
				this.threadStore.setUserPrivateTopic(chatId, userThreadId);
			} catch {
				// Threaded Mode может быть ещё не включён в @BotFather — мягкий fallback в общий чат с ботом
				userThreadId = undefined;
			}
		}

		if (userThreadId) {
			try {
				await this.transport.sendMessage({
					chat_id: chatId,
					message_thread_id: userThreadId,
					text: buildFeedbackWelcomeText(),
					reply_markup: {
						inline_keyboard: [
							[
								{
									text: "← Назад в главное меню",
									callback_data: CALLBACK_MENU_SHOW,
								},
							],
						],
					},
				});

				await this.transport.sendMessage({
					chat_id: chatId,
					text: "✨ Создан отдельный чат для ваших пожеланий и ответов разработчиков!",
					reply_markup: {
						inline_keyboard: [
							[
								{
									text: "💬 Перейти в отдельный чат пожеланий",
									url: `https://t.me/${this.botUsername}/${userThreadId}`,
								},
							],
							[{ text: "← Назад в меню", callback_data: CALLBACK_MENU_SHOW }],
						],
					},
				});
				return;
			} catch {
				this.threadStore.clearUserPrivateTopic(chatId);
			}
		}

		await this.transport.sendMessage({
			chat_id: chatId,
			text: buildFeedbackWelcomeText(),
			reply_markup: {
				inline_keyboard: [
					[{ text: "← Назад в меню", callback_data: CALLBACK_MENU_SHOW }],
				],
			},
		});
	}

	private async handleCallbackQuery(
		query: TelegramCallbackQuery,
	): Promise<void> {
		const chatId = query.message?.chat.id ?? query.from.id;
		const data = query.data ?? "";

		if (data === CALLBACK_FEEDBACK_START) {
			await this.transport.answerCallbackQuery(query.id);
			await this.enterFeedbackChatMode(chatId);
			return;
		}

		if (data === CALLBACK_MENU_SHOW) {
			await this.transport.answerCallbackQuery(query.id);
			await this.sendMainMenu(chatId);
			return;
		}

		if (data === CALLBACK_GUIDE_FALLBACK) {
			await this.transport.answerCallbackQuery(query.id);
			await this.transport.sendMessage({
				chat_id: chatId,
				text: [
					"📖 Короткая памятка BakeCost Pro:",
					"1. Кладовая — меняйте цену масла 1 раз, все торты пересчитаются сами.",
					"2. Калькулятор — добавляет упёк +10%, срезку +12%, коробку +280 ₽ и вашу прибыль.",
					"3. Форма — пересчитывает рецепт с 16 см на 22 см с целыми яйцами.",
					"4. Голос 🎙️ — скажите «Сколько стоит масло?» прямо на кухне.",
					"",
					"(HTTPS-ссылка Мини-приложения ещё не подключена в конфиге MINI_APP_URL)",
				].join("\n"),
				reply_markup: {
					inline_keyboard: [
						[{ text: "← Вернуться в меню", callback_data: CALLBACK_MENU_SHOW }],
					],
				},
			});
			return;
		}

		await this.transport.answerCallbackQuery(query.id);
	}

	private async handleMessage(message: TelegramMessage): Promise<void> {
		const chatId = message.chat.id;
		const rawText = message.text?.trim() ?? "";

		if (
			rawText === "/myid" ||
			rawText.startsWith(`/myid@${this.botUsername}`)
		) {
			await this.transport.sendMessage({
				chat_id: chatId,
				message_thread_id: message.message_thread_id,
				text:
					message.chat.type === "private"
						? `Ваш личный Telegram Chat ID: ${chatId}\nВставьте его в ADMIN_CHAT_ID в telegram-bot/.env`
						: `ID этой группы поддержки: ${chatId}\nВставьте его в SUPPORT_GROUP_ID в telegram-bot/.env`,
			});
			return;
		}

		// Ответ разработчика из закрытой группы поддержки прямо в тикет-чат -> пересылаем кондитеру!
		if (this.supportGroupId && String(chatId) === this.supportGroupId) {
			await this.handleSupportGroupReply(message);
			return;
		}

		if (rawText.startsWith("/start") || rawText === "/menu") {
			await this.sendMainMenu(chatId);
			return;
		}

		if (rawText === "/feedback" || rawText === "Оставить пожелание") {
			await this.enterFeedbackChatMode(chatId);
			return;
		}

		const activeUserThreadId = this.threadStore.getUserPrivateTopic(chatId);
		const isInsideFeedbackThread =
			activeUserThreadId !== undefined &&
			message.message_thread_id === activeUserThreadId;

		const hasPhoto = Array.isArray(message.photo) && message.photo.length > 0;
		const caption = message.caption?.trim() ?? "";
		const feedbackText = hasPhoto ? caption : rawText;

		// Строгая валидация: фото без текстового пояснения отклоняется
		if (hasPhoto && !caption) {
			this.awaitingFeedbackChats.add(chatId);
			await this.transport.sendMessage({
				chat_id: chatId,
				message_thread_id: message.message_thread_id,
				text: [
					"🙏 Только фото без текста отправить нельзя.",
					"Пожалуйста, отправьте скриншот ещё раз с подписью или опишите текстом, что хочется улучшить.",
				].join("\n"),
				reply_markup: {
					inline_keyboard: [
						[{ text: "← Назад в меню", callback_data: CALLBACK_MENU_SHOW }],
					],
				},
			});
			return;
		}

		if (
			!this.awaitingFeedbackChats.has(chatId) &&
			!isInsideFeedbackThread &&
			!hasPhoto &&
			!rawText
		) {
			await this.sendMainMenu(chatId);
			return;
		}

		if (!feedbackText) {
			this.awaitingFeedbackChats.add(chatId);
			await this.transport.sendMessage({
				chat_id: chatId,
				message_thread_id: message.message_thread_id,
				text: "Напишите пожелание текстом или прикрепите фото с подписью 🙂",
				reply_markup: {
					inline_keyboard: [
						[{ text: "← Назад в меню", callback_data: CALLBACK_MENU_SHOW }],
					],
				},
			});
			return;
		}

		await this.acceptFeedback(
			chatId,
			message.from,
			feedbackText,
			message,
			isInsideFeedbackThread,
		);
	}

	private async handleSupportGroupReply(
		message: TelegramMessage,
	): Promise<void> {
		if (message.from?.is_bot || !message.message_thread_id) {
			return;
		}

		const targetUserChatId = this.threadStore.getUserChatByAdminTopic(
			message.message_thread_id,
		);
		if (!targetUserChatId) {
			return;
		}

		const targetUserThreadId =
			this.threadStore.getUserPrivateTopic(targetUserChatId);
		const hasPhoto = Array.isArray(message.photo) && message.photo.length > 0;
		const replyCaption = message.caption?.trim() ?? "";
		const replyText = message.text?.trim() ?? "";

		if (hasPhoto && message.photo) {
			const largest = message.photo[message.photo.length - 1];
			if (!largest) return;
			await this.transport.sendPhoto({
				chat_id: targetUserChatId,
				message_thread_id: targetUserThreadId,
				photo: largest.file_id,
				caption: `💌 Ответ команды BakeCost Pro:\n\n${replyCaption}`.trim(),
			});
			return;
		}

		if (replyText) {
			await this.transport.sendMessage({
				chat_id: targetUserChatId,
				message_thread_id: targetUserThreadId,
				text: `💌 Ответ команды BakeCost Pro:\n\n${replyText}`,
			});
		}
	}

	private async resolveAdminTicketTopic(
		from: TelegramUser | undefined,
		chatId: number,
	): Promise<number | null> {
		if (!this.supportGroupId) {
			return null;
		}

		const existing = this.threadStore.getAdminTicketTopic(chatId);
		if (existing !== undefined) {
			return existing;
		}

		try {
			const created = await this.transport.createForumTopic({
				chat_id: this.supportGroupId,
				name: formatAdminTicketTitle(from, chatId),
				icon_color: TOPIC_COLOR_SAGE,
			});
			this.threadStore.setAdminTicketTopic(chatId, created.message_thread_id);
			return created.message_thread_id;
		} catch {
			return null;
		}
	}

	private async acceptFeedback(
		chatId: number,
		from: TelegramUser | undefined,
		feedbackText: string,
		message: TelegramMessage,
		isInsideFeedbackThread: boolean,
	): Promise<void> {
		const largestPhoto =
			Array.isArray(message.photo) && message.photo.length > 0
				? message.photo[message.photo.length - 1]
				: undefined;

		const adminTopicThreadId = await this.resolveAdminTicketTopic(from, chatId);

		const record: FeedbackRecord = {
			createdAt: new Date(message.date * 1000).toISOString(),
			chatId,
			userThreadId:
				message.message_thread_id ??
				this.threadStore.getUserPrivateTopic(chatId) ??
				null,
			adminTopicThreadId,
			username: from?.username ? `@${from.username}` : "без юзернейма",
			firstName: from?.first_name ?? "Кондитер",
			text: feedbackText,
			photoFileId: largestPhoto?.file_id ?? null,
		};

		if (this.onFeedbackSaved) {
			await this.onFeedbackSaved(record);
		}

		const ticketHeader = `🍰 Пожелание BakeCost Pro\nОт: ${record.firstName} (${record.username}, id=${record.chatId})\n\n${record.text}`;

		if (this.supportGroupId && adminTopicThreadId !== null) {
			if (record.photoFileId) {
				await this.transport.sendPhoto({
					chat_id: this.supportGroupId,
					message_thread_id: adminTopicThreadId,
					photo: record.photoFileId,
					caption: ticketHeader,
				});
			} else {
				await this.transport.sendMessage({
					chat_id: this.supportGroupId,
					message_thread_id: adminTopicThreadId,
					text: ticketHeader,
				});
			}
		} else if (this.supportGroupId) {
			const groupFallbackNote = `${ticketHeader}\n\n💡 Подсказка: включите «Темы» в группе и дайте боту право «Управление темами», чтобы на каждого автора создавался отдельный чат-тикет.`;
			if (record.photoFileId) {
				await this.transport.sendPhoto({
					chat_id: this.supportGroupId,
					photo: record.photoFileId,
					caption: groupFallbackNote,
				});
			} else {
				await this.transport.sendMessage({
					chat_id: this.supportGroupId,
					text: groupFallbackNote,
				});
			}
		} else if (this.adminChatId && this.adminChatId !== String(chatId)) {
			if (record.photoFileId) {
				await this.transport.sendPhoto({
					chat_id: this.adminChatId,
					photo: record.photoFileId,
					caption: ticketHeader,
				});
			} else {
				await this.transport.sendMessage({
					chat_id: this.adminChatId,
					text: ticketHeader,
				});
			}
		}

		if (!isInsideFeedbackThread) {
			this.awaitingFeedbackChats.delete(chatId);
		}

		await this.transport.sendMessage({
			chat_id: chatId,
			message_thread_id: message.message_thread_id,
			text: "❤️ Спасибо! Ваше пожелание принято и передано команде BakeCost Pro. Если разработчики ответят — сообщение придёт прямо сюда!",
			reply_markup: {
				inline_keyboard: [
					[
						{
							text: "💬 Написать ещё пожелание",
							callback_data: CALLBACK_FEEDBACK_START,
						},
					],
					[{ text: "🏠 Главное меню", callback_data: CALLBACK_MENU_SHOW }],
				],
			},
		});
	}
}
