import { type AlphaPoolStore, InMemoryAlphaPoolStore } from "./alpha-store.js";
import type {
	AlphaApplicationRecord,
	AlphaMethodChoice,
	AlphaPlatformChoice,
	AlphaVolumeChoice,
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

export const CALLBACK_ALPHA_PLAT_ANDROID = "alpha:plat:android";
export const CALLBACK_ALPHA_PLAT_IPHONE = "alpha:plat:iphone";
export const CALLBACK_ALPHA_VOL_GTE3 = "alpha:vol:gte3";
export const CALLBACK_ALPHA_VOL_LT3 = "alpha:vol:lt3";
export const CALLBACK_ALPHA_METH_NOTEBOOK = "alpha:meth:notebook";
export const CALLBACK_ALPHA_METH_EXCEL = "alpha:meth:excel";
export const CALLBACK_ALPHA_METH_EYEBALL = "alpha:meth:eyeball";
export const CALLBACK_ALPHA_METH_OTHER = "alpha:meth:other_app";
export const CALLBACK_ALPHA_RULES_ACCEPT = "alpha:rules:accept";
export const CALLBACK_ALPHA_RULES_DECLINE = "alpha:rules:decline";
export const CALLBACK_ALPHA_APPROVE_PREFIX = "alpha:approve:";
export const CALLBACK_ALPHA_REJECT_PREFIX = "alpha:reject:";
export const CALLBACK_ALPHA_REVOKE_PREFIX = "alpha:revoke:";
export const CALLBACK_ALPHA_GRANT_PRO_PREFIX = "alpha:grant_pro:";
export const CALLBACK_ALPHA_GRACE_UNLOCK = "alpha:grace:unlock";
export const CALLBACK_ALPHA_GRACE_LOCK = "alpha:grace:lock";

const TOPIC_COLOR_TERRACOTTA = 16478047;
const TOPIC_COLOR_SAGE = 9367192;

interface AlphaSessionDraft {
	username: string;
	firstName: string;
	platform?: AlphaPlatformChoice;
	weeklyVolume?: AlphaVolumeChoice;
	currentMethod?: AlphaMethodChoice;
}

const METHOD_LABELS: Record<AlphaMethodChoice, string> = {
	notebook: "Тетрадь / блокнот",
	excel: "Excel / таблицы",
	eyeball: "На глаз",
	other_app: "Другое приложение",
};

export interface BakeCostBotOptions {
	transport: TelegramBotTransport;
	botUsername?: string;
	miniAppUrl?: string;
	adminChatId?: string | number;
	supportGroupId?: string | number;
	apkDownloadUrl?: string;
	foundingChefsChatUrl?: string;
	threadStore?: ThreadMappingStore;
	alphaStore?: AlphaPoolStore;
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

function formatUserIdentity(
	from: TelegramUser | undefined,
	chatId: number,
): {
	username: string;
	firstName: string;
} {
	return {
		username: from?.username ? `@${from.username}` : `id${chatId}`,
		firstName: from?.first_name?.trim() || "Кондитер",
	};
}

export class BakeCostFeedbackBot {
	private readonly transport: TelegramBotTransport;
	private readonly botUsername: string;
	private readonly miniAppUrl?: string;
	private readonly adminChatId?: string;
	private readonly supportGroupId?: string;
	private readonly apkDownloadUrl?: string;
	private readonly foundingChefsChatUrl?: string;
	private readonly threadStore: ThreadMappingStore;
	private readonly alphaStore: AlphaPoolStore;
	private readonly onFeedbackSaved?: (
		record: FeedbackRecord,
	) => Promise<void> | void;
	private readonly awaitingFeedbackChats = new Set<number>();
	private readonly alphaSessions = new Map<number, AlphaSessionDraft>();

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
		this.apkDownloadUrl = isValidHttpsUrl(options.apkDownloadUrl)
			? options.apkDownloadUrl.trim()
			: undefined;
		this.foundingChefsChatUrl = isValidHttpsUrl(options.foundingChefsChatUrl)
			? options.foundingChefsChatUrl.trim()
			: undefined;
		this.threadStore = options.threadStore ?? new InMemoryThreadStore();
		this.alphaStore = options.alphaStore ?? new InMemoryAlphaPoolStore();
		this.onFeedbackSaved = options.onFeedbackSaved;
	}

	public isAwaitingFeedback(chatId: number): boolean {
		return this.awaitingFeedbackChats.has(chatId);
	}

	private isAuthorizedAdmin(chatId: number, userId?: number): boolean {
		if (this.supportGroupId && String(chatId) === this.supportGroupId) {
			return true;
		}
		if (
			this.adminChatId &&
			(String(chatId) === this.adminChatId ||
				(userId !== undefined && String(userId) === this.adminChatId))
		) {
			return true;
		}
		return false;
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

	private async startAlphaQualification(
		chatId: number,
		from: TelegramUser | undefined,
	): Promise<void> {
		this.awaitingFeedbackChats.delete(chatId);
		const existingApp = this.alphaStore.getApplication(chatId);
		if (existingApp?.decision === "approved" && existingApp.assignedKey) {
			const keyRecord = this.alphaStore.getKeyRecord(existingApp.assignedKey);
			if (keyRecord && keyRecord.status !== "revoked") {
				await this.sendApprovedOnboarding(chatId, existingApp.assignedKey);
				return;
			}
		}

		if (existingApp?.decision === "pending_admin") {
			await this.transport.sendMessage({
				chat_id: chatId,
				text: "⏳ Ваша заявка уже на рассмотрении. Как только место в пуле подтвердится, персональный ключ придёт прямо сюда.",
			});
			return;
		}

		const identity = formatUserIdentity(from, chatId);
		this.alphaSessions.set(chatId, {
			username: identity.username,
			firstName: identity.firstName,
		});

		await this.transport.sendMessage({
			chat_id: chatId,
			text: [
				"🔒 Закрытый альфа-тест BakeCost Pro (строго 15 мест)",
				"",
				"Вопрос 1 из 4: На каком телефоне вы работаете на кухне?",
			].join("\n"),
			reply_markup: {
				inline_keyboard: [
					[
						{
							text: "📱 Android",
							callback_data: CALLBACK_ALPHA_PLAT_ANDROID,
						},
						{
							text: "🍏 iPhone",
							callback_data: CALLBACK_ALPHA_PLAT_IPHONE,
						},
					],
				],
			},
		});
	}

	private async sendApprovedOnboarding(
		chatId: number,
		key: string,
	): Promise<void> {
		const lines = [
			"🎉 Вы приняты в закрытый клуб «Founding Chefs» BakeCost Pro!",
			"",
			`🔑 Ваш персональный ключ шефа: ${key}`,
			"В обмен на 3 реальных расчёта за 14 дней и честный отзыв за вами закрепляются 3 месяца PRO бесплатно + персональная скидка на подписку навсегда (вся ваша база остаётся с вами).",
			"",
			"Что делать дальше:",
		];

		if (this.apkDownloadUrl) {
			lines.push(`1. Скачайте приложение (Android): ${this.apkDownloadUrl}`);
		} else {
			lines.push(
				"1. Установите тестовый файл сборки APK (пришлём следующим сообщением).",
			);
		}
		lines.push(`2. При первом запуске введите ключ ${key}.`);
		if (this.foundingChefsChatUrl) {
			lines.push(
				`3. Вступите в закрытый чат 15 мастеров: ${this.foundingChefsChatUrl}`,
			);
		}

		const buttons: InlineKeyboardButton[][] = [];
		if (this.apkDownloadUrl) {
			buttons.push([
				{ text: "📲 Скачать Android APK", url: this.apkDownloadUrl },
			]);
		}
		if (this.foundingChefsChatUrl) {
			buttons.push([
				{ text: "💬 Чат Founding Chefs", url: this.foundingChefsChatUrl },
			]);
		}

		await this.transport.sendMessage({
			chat_id: chatId,
			text: lines.join("\n"),
			reply_markup:
				buttons.length > 0 ? { inline_keyboard: buttons } : undefined,
		});
	}

	private async sendAdminPoolSummary(
		chatId: number,
		messageThreadId?: number,
	): Promise<void> {
		const summary = this.alphaStore.getSummary();
		const lines = [
			"📊 Пул закрытого альфа-теста BakeCost Pro",
			"",
			`Свободно мест: ${summary.available} из ${summary.total}`,
			`Выдано: ${summary.assigned} (🎁 PRO 3м: ${summary.proGranted}) | Отозвано: ${summary.revoked} | Лист ожидания iOS: ${summary.iosWaitlist}`,
			`Режим без лимита времени («как есть»): ${summary.graceUnlocked ? "🔓 ВКЛ" : "🔒 ВЫКЛ"}`,
		];

		if (summary.staleKeys.length > 0) {
			lines.push(`⚠️ Без активности >= 7 дн.: ${summary.staleKeys.join(", ")}`);
		}

		const activeOrRevoked = summary.records.filter(
			(r) => r.status !== "available",
		);
		if (activeOrRevoked.length > 0) {
			lines.push("", "Статус выданных ключей:");
			for (const rec of activeOrRevoked) {
				const owner = rec.assignedUsername ?? "неизвестно";
				const staleMark = summary.staleKeys.includes(rec.key) ? " ⚠️ >7д" : "";
				const rewardMark = rec.rewardTier ? " 🎁 PRO 3м" : "";
				const statusIcon = rec.status === "revoked" ? "🚫" : "✅";
				const pulseInfo = rec.lastPulseAt
					? `десертов: ${rec.dessertsCount}, заказов: ${rec.ordersCount}`
					: "пульса ещё не было";
				lines.push(
					`${statusIcon} ${rec.key} (${owner}) — ${pulseInfo}${rewardMark}${staleMark}`,
				);
			}
		}

		const keyboardRows: InlineKeyboardButton[][] = summary.records
			.filter((r) => r.status === "assigned")
			.map((r) => {
				const row: InlineKeyboardButton[] = [
					{
						text: `🚫 Отозвать ${r.key} (${r.assignedFirstName ?? r.assignedUsername ?? ""})`.trim(),
						callback_data: `${CALLBACK_ALPHA_REVOKE_PREFIX}${r.key}`,
					},
				];
				if (!r.rewardTier) {
					row.push({
						text: `🎁 +3м PRO ${r.key}`,
						callback_data: `${CALLBACK_ALPHA_GRANT_PRO_PREFIX}${r.key}`,
					});
				}
				return row;
			});

		keyboardRows.push([
			summary.graceUnlocked
				? {
						text: "🔒 Вернуть контроль срока 35 дн.",
						callback_data: CALLBACK_ALPHA_GRACE_LOCK,
					}
				: {
						text: "🔓 Оставить всем активным «как есть» (снять лимит)",
						callback_data: CALLBACK_ALPHA_GRACE_UNLOCK,
					},
		]);

		await this.transport.sendMessage({
			chat_id: chatId,
			message_thread_id: messageThreadId,
			text: lines.join("\n"),
			reply_markup: { inline_keyboard: keyboardRows },
		});
	}

	private async grantProRewardAndNotify(
		key: string,
	): Promise<{ granted: boolean; message: string }> {
		const updated = this.alphaStore.grantProReward(key);
		if (!updated) {
			return {
				granted: false,
				message: `⚠️ Ключ "${key}" не найден или уже отозван.`,
			};
		}

		if (updated.assignedToChatId) {
			try {
				await this.transport.sendMessage({
					chat_id: updated.assignedToChatId,
					text: [
						`🎁 Поздравляем! По вашему ключу ${updated.key} начислены 3 месяца PRO бесплатно (+90 дней) и закреплена персональная скидка на подписку навсегда.`,
						"",
						"При следующем открытии BakeCost Pro с интернетом срок продлится автоматически — переустанавливать приложение не нужно, все рецепты и клиенты сохраняются.",
					].join("\n"),
				});
			} catch {
				// Не блокируем подтверждение админу, если пользователь закрыл диалог с ботом
			}
		}

		return {
			granted: true,
			message: `🎁 По ключу ${updated.key} начислено +90 дней (3 мес PRO). При следующем онлайн-пульсе приложение продлится автоматически.`,
		};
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
									text: "← Назад в меню / Инструкция",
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
							[
								{
									text: "← Назад в меню / Инструкция",
									callback_data: CALLBACK_MENU_SHOW,
								},
							],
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
					[
						{
							text: "← Назад в меню / Инструкция",
							callback_data: CALLBACK_MENU_SHOW,
						},
					],
				],
			},
		});
	}

	private async handleAlphaCallback(
		query: TelegramCallbackQuery,
		chatId: number,
		data: string,
	): Promise<boolean> {
		const identity = formatUserIdentity(query.from, chatId);
		const nowIso = new Date().toISOString();

		if (data === CALLBACK_ALPHA_PLAT_IPHONE) {
			await this.transport.answerCallbackQuery(query.id);
			this.alphaSessions.delete(chatId);
			this.alphaStore.saveApplication({
				chatId,
				username: identity.username,
				firstName: identity.firstName,
				platform: "iphone",
				agreedToRules: false,
				decision: "waitlist_ios",
				createdAt: nowIso,
				updatedAt: nowIso,
			});
			await this.transport.sendMessage({
				chat_id: chatId,
				text: "🍏 Спасибо! Первая волна закрытого теста идёт только на Android. Мы записали вас в лист ожидания iOS — напишем сразу, как только откроем тест для iPhone.",
			});
			return true;
		}

		if (data === CALLBACK_ALPHA_PLAT_ANDROID) {
			await this.transport.answerCallbackQuery(query.id);
			this.alphaSessions.set(chatId, {
				username: identity.username,
				firstName: identity.firstName,
				platform: "android",
			});
			await this.transport.sendMessage({
				chat_id: chatId,
				text: "Вопрос 2 из 4: Сколько тортов / бенто / десертов на заказ вы готовите в неделю?",
				reply_markup: {
					inline_keyboard: [
						[
							{
								text: "🔥 3+ заказа в неделю",
								callback_data: CALLBACK_ALPHA_VOL_GTE3,
							},
						],
						[
							{
								text: "🧁 1–2 заказа в месяц",
								callback_data: CALLBACK_ALPHA_VOL_LT3,
							},
						],
					],
				},
			});
			return true;
		}

		if (data === CALLBACK_ALPHA_VOL_LT3) {
			await this.transport.answerCallbackQuery(query.id);
			this.alphaSessions.delete(chatId);
			this.alphaStore.saveApplication({
				chatId,
				username: identity.username,
				firstName: identity.firstName,
				platform: "android",
				weeklyVolume: "lt3",
				agreedToRules: false,
				decision: "rejected_volume",
				createdAt: nowIso,
				updatedAt: nowIso,
			});
			await this.transport.sendMessage({
				chat_id: chatId,
				text: "Спасибо за интерес! Первую волну мы тестируем только на плотном потоке от 3+ заказов в неделю, чтобы проверить нагрузку на кухне. Записали вас в лист открытого релиза.",
			});
			return true;
		}

		if (data === CALLBACK_ALPHA_VOL_GTE3) {
			await this.transport.answerCallbackQuery(query.id);
			const draft = this.alphaSessions.get(chatId) ?? {
				username: identity.username,
				firstName: identity.firstName,
				platform: "android",
			};
			draft.weeklyVolume = "gte3";
			this.alphaSessions.set(chatId, draft);

			await this.transport.sendMessage({
				chat_id: chatId,
				text: "Вопрос 3 из 4: В чём вы сейчас считаете себестоимость и цены для клиентов?",
				reply_markup: {
					inline_keyboard: [
						[
							{
								text: "📒 Тетрадь / блокнот",
								callback_data: CALLBACK_ALPHA_METH_NOTEBOOK,
							},
							{
								text: "📊 Excel / таблицы",
								callback_data: CALLBACK_ALPHA_METH_EXCEL,
							},
						],
						[
							{
								text: "👀 На глаз",
								callback_data: CALLBACK_ALPHA_METH_EYEBALL,
							},
							{
								text: "📱 Другое приложение",
								callback_data: CALLBACK_ALPHA_METH_OTHER,
							},
						],
					],
				},
			});
			return true;
		}

		if (data.startsWith("alpha:meth:")) {
			await this.transport.answerCallbackQuery(query.id);
			const method = data.replace("alpha:meth:", "") as AlphaMethodChoice;
			const draft = this.alphaSessions.get(chatId) ?? {
				username: identity.username,
				firstName: identity.firstName,
				platform: "android",
				weeklyVolume: "gte3",
			};
			draft.currentMethod = method;
			this.alphaSessions.set(chatId, draft);

			await this.transport.sendMessage({
				chat_id: chatId,
				text: [
					"Вопрос 4 из 4: Условия закрытого пула «Founding Chefs»",
					"",
					"Доступ выдаётся в обмен на 3 реальных расчёта за 14 дней и честный отзыв (взамен — 3 месяца PRO бесплатно + персональная скидка на подписку навсегда, а вся ваша база остаётся с вами).",
					"",
					"⚠️ Правило пула: если приложение не используется или нет обратной связи 7 дней — ключ аннулируется системой, а место автоматически уходит следующему мастеру из очереди. Повторное восстановление в тестовый пул невозможно.",
				].join("\n"),
				reply_markup: {
					inline_keyboard: [
						[
							{
								text: "✅ Принимаю правила пула",
								callback_data: CALLBACK_ALPHA_RULES_ACCEPT,
							},
						],
						[
							{
								text: "❌ Не подходит",
								callback_data: CALLBACK_ALPHA_RULES_DECLINE,
							},
						],
					],
				},
			});
			return true;
		}

		if (data === CALLBACK_ALPHA_RULES_DECLINE) {
			await this.transport.answerCallbackQuery(query.id);
			const draft = this.alphaSessions.get(chatId);
			this.alphaSessions.delete(chatId);
			this.alphaStore.saveApplication({
				chatId,
				username: identity.username,
				firstName: identity.firstName,
				platform: draft?.platform ?? "android",
				weeklyVolume: draft?.weeklyVolume ?? "gte3",
				currentMethod: draft?.currentMethod,
				agreedToRules: false,
				decision: "rejected_rules",
				createdAt: nowIso,
				updatedAt: nowIso,
			});
			await this.transport.sendMessage({
				chat_id: chatId,
				text: "Поняли вас, спасибо за честность! Места в пуле оставляем для мастеров, готовых тестировать приложение прямо сейчас.",
			});
			return true;
		}

		if (data === CALLBACK_ALPHA_RULES_ACCEPT) {
			await this.transport.answerCallbackQuery(query.id);
			const draft = this.alphaSessions.get(chatId);
			this.alphaSessions.delete(chatId);

			const adminTopicThreadId = await this.resolveAdminTicketTopic(
				query.from,
				chatId,
			);
			const appRecord: AlphaApplicationRecord = {
				chatId,
				username: identity.username,
				firstName: identity.firstName,
				platform: draft?.platform ?? "android",
				weeklyVolume: draft?.weeklyVolume ?? "gte3",
				currentMethod: draft?.currentMethod ?? "notebook",
				agreedToRules: true,
				decision: "pending_admin",
				adminTopicThreadId,
				createdAt: nowIso,
				updatedAt: nowIso,
			};
			this.alphaStore.saveApplication(appRecord);

			await this.transport.sendMessage({
				chat_id: chatId,
				text: [
					"✅ Заявка отправлена на отбор!",
					"",
					"Мы проверим свободные места в пуле из 15 мастеров. Если заявка будет одобрена, ваш персональный ключ и инструкция придут прямо сюда.",
				].join("\n"),
			});

			const methodText = appRecord.currentMethod
				? METHOD_LABELS[appRecord.currentMethod]
				: "не указано";
			const adminCardText = [
				"📝 Новая заявка в закрытый альфа-тест (15 мест)",
				`Кандидат: ${appRecord.firstName} (${appRecord.username}, id=${appRecord.chatId})`,
				"Платформа: Android",
				"Поток: 3+ заказа в неделю",
				`Текущий учёт: ${methodText}`,
				"Правило 7 дней и без возврата: ✅ Принято",
			].join("\n");

			const adminMarkup: InlineKeyboardMarkup = {
				inline_keyboard: [
					[
						{
							text: "✅ Одобрить и выдать ключ",
							callback_data: `${CALLBACK_ALPHA_APPROVE_PREFIX}${chatId}`,
						},
						{
							text: "❌ Отклонить",
							callback_data: `${CALLBACK_ALPHA_REJECT_PREFIX}${chatId}`,
						},
					],
				],
			};

			if (this.supportGroupId) {
				await this.transport.sendMessage({
					chat_id: this.supportGroupId,
					message_thread_id: adminTopicThreadId ?? undefined,
					text: adminCardText,
					reply_markup: adminMarkup,
				});
			} else if (this.adminChatId) {
				await this.transport.sendMessage({
					chat_id: this.adminChatId,
					text: adminCardText,
					reply_markup: adminMarkup,
				});
			}
			return true;
		}

		if (data.startsWith(CALLBACK_ALPHA_APPROVE_PREFIX)) {
			if (!this.isAuthorizedAdmin(chatId, query.from.id)) {
				await this.transport.answerCallbackQuery(
					query.id,
					"Недостаточно прав для одобрения заявки.",
				);
				return true;
			}

			const targetChatId = Number(
				data.slice(CALLBACK_ALPHA_APPROVE_PREFIX.length),
			);
			const existingApp = this.alphaStore.getApplication(targetChatId);
			if (!Number.isFinite(targetChatId) || !existingApp) {
				await this.transport.answerCallbackQuery(
					query.id,
					"Заявка не найдена.",
				);
				return true;
			}

			const assigned = this.alphaStore.assignNextAvailableKey(
				targetChatId,
				existingApp.username,
				existingApp.firstName,
			);
			if (!assigned) {
				await this.transport.answerCallbackQuery(
					query.id,
					"Все 15 мест заняты! Отзовите неактивный ключ через /pool.",
				);
				return true;
			}

			this.alphaStore.saveApplication({
				...existingApp,
				decision: "approved",
				assignedKey: assigned.key,
				updatedAt: nowIso,
			});

			await this.transport.answerCallbackQuery(
				query.id,
				`Выдан ключ ${assigned.key}`,
			);
			await this.sendApprovedOnboarding(targetChatId, assigned.key);

			await this.transport.sendMessage({
				chat_id: chatId,
				message_thread_id: query.message?.message_thread_id,
				text: `✅ Кандидату ${existingApp.firstName} (${existingApp.username}) выдан ключ ${assigned.key}.`,
				reply_markup: {
					inline_keyboard: [
						[
							{
								text: `🚫 Отозвать ${assigned.key}`,
								callback_data: `${CALLBACK_ALPHA_REVOKE_PREFIX}${assigned.key}`,
							},
						],
					],
				},
			});
			return true;
		}

		if (data.startsWith(CALLBACK_ALPHA_REJECT_PREFIX)) {
			if (!this.isAuthorizedAdmin(chatId, query.from.id)) {
				await this.transport.answerCallbackQuery(
					query.id,
					"Недостаточно прав.",
				);
				return true;
			}

			const targetChatId = Number(
				data.slice(CALLBACK_ALPHA_REJECT_PREFIX.length),
			);
			const existingApp = this.alphaStore.getApplication(targetChatId);
			if (existingApp) {
				this.alphaStore.saveApplication({
					...existingApp,
					decision: "rejected_admin",
					updatedAt: nowIso,
				});
				await this.transport.sendMessage({
					chat_id: targetChatId,
					text: "Спасибо за заявку! На текущую волну из 15 мест набор уже закрыт — мы добавили вас в лист ожидания следующей волны.",
				});
			}

			await this.transport.answerCallbackQuery(query.id, "Заявка отклонена");
			await this.transport.sendMessage({
				chat_id: chatId,
				message_thread_id: query.message?.message_thread_id,
				text: `❌ Заявка кандидата id=${targetChatId} отклонена.`,
			});
			return true;
		}

		if (data.startsWith(CALLBACK_ALPHA_REVOKE_PREFIX)) {
			if (!this.isAuthorizedAdmin(chatId, query.from.id)) {
				await this.transport.answerCallbackQuery(
					query.id,
					"Недостаточно прав для отзыва ключа.",
				);
				return true;
			}

			const key = data.slice(CALLBACK_ALPHA_REVOKE_PREFIX.length).trim();
			const revoked = this.alphaStore.revokeKey(
				key,
				"Отозвано администратором из-за неактивности",
				nowIso,
			);
			if (!revoked) {
				await this.transport.answerCallbackQuery(query.id, "Ключ не найден.");
				return true;
			}

			await this.transport.answerCallbackQuery(
				query.id,
				`Ключ ${revoked.key} аннулирован`,
			);
			await this.transport.sendMessage({
				chat_id: chatId,
				message_thread_id: query.message?.message_thread_id,
				text: `🚫 Ключ ${revoked.key} аннулирован. При следующем выходе телефона в сеть приложение заблокируется автоматически.`,
			});
			return true;
		}

		if (data.startsWith(CALLBACK_ALPHA_GRANT_PRO_PREFIX)) {
			if (!this.isAuthorizedAdmin(chatId, query.from.id)) {
				await this.transport.answerCallbackQuery(
					query.id,
					"Недостаточно прав для начисления PRO.",
				);
				return true;
			}

			const key = data.slice(CALLBACK_ALPHA_GRANT_PRO_PREFIX.length).trim();
			const result = await this.grantProRewardAndNotify(key);
			await this.transport.answerCallbackQuery(
				query.id,
				result.granted ? "3 месяца PRO начислены" : "Ключ недоступен",
			);
			await this.transport.sendMessage({
				chat_id: chatId,
				message_thread_id: query.message?.message_thread_id,
				text: result.message,
			});
			return true;
		}

		if (
			data === CALLBACK_ALPHA_GRACE_UNLOCK ||
			data === CALLBACK_ALPHA_GRACE_LOCK
		) {
			if (!this.isAuthorizedAdmin(chatId, query.from.id)) {
				await this.transport.answerCallbackQuery(
					query.id,
					"Недостаточно прав для изменения режима пула.",
				);
				return true;
			}

			const unlocked = data === CALLBACK_ALPHA_GRACE_UNLOCK;
			this.alphaStore.setGraceUnlocked(unlocked);
			await this.transport.answerCallbackQuery(
				query.id,
				unlocked ? "Лимит срока снят" : "Контроль срока включён",
			);
			await this.transport.sendMessage({
				chat_id: chatId,
				message_thread_id: query.message?.message_thread_id,
				text: unlocked
					? "🔓 Режим «как есть» включён: все активные (не отозванные) участники смогут пользоваться своей базой без блокировки срока, пока ждут обновления релиза."
					: "🔒 Возвращён стандартный контроль срока действия ключей.",
			});
			return true;
		}

		return false;
	}

	private async handleCallbackQuery(
		query: TelegramCallbackQuery,
	): Promise<void> {
		const chatId = query.message?.chat.id ?? query.from.id;
		const data = query.data ?? "";

		if (data.startsWith("alpha:")) {
			const handled = await this.handleAlphaCallback(query, chatId, data);
			if (handled) return;
		}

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

		// Админские команды пула: /pool и /revoke CHEF-2026-XX
		if (
			rawText === "/pool" ||
			rawText.startsWith(`/pool@${this.botUsername}`)
		) {
			if (!this.isAuthorizedAdmin(chatId, message.from?.id)) {
				await this.transport.sendMessage({
					chat_id: chatId,
					text: "Команда доступна только организатору тестирования.",
				});
				return;
			}
			await this.sendAdminPoolSummary(chatId, message.message_thread_id);
			return;
		}

		if (rawText.startsWith("/revoke ")) {
			if (!this.isAuthorizedAdmin(chatId, message.from?.id)) {
				await this.transport.sendMessage({
					chat_id: chatId,
					text: "Команда доступна только организатору тестирования.",
				});
				return;
			}
			const keyToRevoke = rawText.slice("/revoke ".length).trim();
			const revoked = this.alphaStore.revokeKey(
				keyToRevoke,
				"Отозвано командой /revoke",
			);
			await this.transport.sendMessage({
				chat_id: chatId,
				message_thread_id: message.message_thread_id,
				text: revoked
					? `🚫 Ключ ${revoked.key} аннулирован.`
					: `⚠️ Ключ "${keyToRevoke}" не найден в пуле.`,
			});
			return;
		}

		if (rawText.startsWith("/grant_pro ")) {
			if (!this.isAuthorizedAdmin(chatId, message.from?.id)) {
				await this.transport.sendMessage({
					chat_id: chatId,
					text: "Команда доступна только организатору тестирования.",
				});
				return;
			}
			const keyToReward = rawText.slice("/grant_pro ".length).trim();
			const result = await this.grantProRewardAndNotify(keyToReward);
			await this.transport.sendMessage({
				chat_id: chatId,
				message_thread_id: message.message_thread_id,
				text: result.message,
			});
			return;
		}

		if (
			rawText === "/unlock_pool" ||
			rawText.startsWith(`/unlock_pool@${this.botUsername}`) ||
			rawText === "/lock_pool" ||
			rawText.startsWith(`/lock_pool@${this.botUsername}`)
		) {
			if (!this.isAuthorizedAdmin(chatId, message.from?.id)) {
				await this.transport.sendMessage({
					chat_id: chatId,
					text: "Команда доступна только организатору тестирования.",
				});
				return;
			}
			const unlocked = rawText.startsWith("/unlock_pool");
			this.alphaStore.setGraceUnlocked(unlocked);
			await this.transport.sendMessage({
				chat_id: chatId,
				message_thread_id: message.message_thread_id,
				text: unlocked
					? "🔓 Бессрочный режим «как есть» включён для всех активных ключей."
					: "🔒 Возвращён контроль срока действия ключей.",
			});
			return;
		}

		// Ответ разработчика из закрытой группы поддержки прямо в тикет-чат -> пересылаем кондитеру!
		if (this.supportGroupId && String(chatId) === this.supportGroupId) {
			await this.handleSupportGroupReply(message);
			return;
		}

		if (/^\/start(?:@\S+)?\s+alpha$/i.test(rawText) || rawText === "/alpha") {
			await this.startAlphaQualification(chatId, message.from);
			return;
		}

		if (/^\/start(?:@\S+)?\s+feedback$/i.test(rawText)) {
			await this.enterFeedbackChatMode(chatId);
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
