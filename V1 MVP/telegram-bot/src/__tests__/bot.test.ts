import { beforeEach, describe, expect, it, vi } from "vitest";
import { InMemoryAlphaPoolStore } from "../alpha-store.js";
import {
	BakeCostFeedbackBot,
	CALLBACK_ALPHA_APPROVE_PREFIX,
	CALLBACK_ALPHA_GRACE_UNLOCK,
	CALLBACK_ALPHA_GRANT_PRO_PREFIX,
	CALLBACK_ALPHA_METH_EXCEL,
	CALLBACK_ALPHA_METH_NOTEBOOK,
	CALLBACK_ALPHA_PLAT_ANDROID,
	CALLBACK_ALPHA_PLAT_IPHONE,
	CALLBACK_ALPHA_REVOKE_PREFIX,
	CALLBACK_ALPHA_RULES_ACCEPT,
	CALLBACK_ALPHA_RULES_DECLINE,
	CALLBACK_ALPHA_VOL_GTE3,
	CALLBACK_ALPHA_VOL_LT3,
	CALLBACK_FEEDBACK_START,
	CALLBACK_GUIDE_FALLBACK,
	CALLBACK_MENU_SHOW,
	buildMainMenuMarkup,
	isValidHttpsUrl,
} from "../bot-handler.js";
import type { FeedbackRecord, TelegramBotTransport } from "../bot-types.js";
import { InMemoryThreadStore } from "../thread-store.js";

function createMockTransport(options?: {
	failPrivateForumTopic?: boolean;
	failGroupForumTopic?: boolean;
}) {
	const sendMessage = vi
		.fn<TelegramBotTransport["sendMessage"]>()
		.mockResolvedValue();
	const sendPhoto = vi
		.fn<TelegramBotTransport["sendPhoto"]>()
		.mockResolvedValue();
	const answerCallbackQuery = vi
		.fn<TelegramBotTransport["answerCallbackQuery"]>()
		.mockResolvedValue();

	let topicSeq = 100;
	const createForumTopic = vi
		.fn<TelegramBotTransport["createForumTopic"]>()
		.mockImplementation(async (params) => {
			if (options?.failPrivateForumTopic && Number(params.chat_id) > 0) {
				throw new Error("Bad Request: topics are not enabled in private chats");
			}
			if (options?.failGroupForumTopic && Number(params.chat_id) < 0) {
				throw new Error("Bad Request: the chat is not a forum");
			}
			topicSeq += 1;
			return {
				message_thread_id: topicSeq,
				name: params.name,
				icon_color: params.icon_color,
			};
		});

	const transport: TelegramBotTransport = {
		sendMessage,
		sendPhoto,
		answerCallbackQuery,
		createForumTopic,
	};

	return {
		transport,
		sendMessage,
		sendPhoto,
		answerCallbackQuery,
		createForumTopic,
	};
}

describe("BakeCostFeedbackBot (@Bake_inform_bot)", () => {
	let mock: ReturnType<typeof createMockTransport>;
	let savedRecords: FeedbackRecord[];

	beforeEach(() => {
		mock = createMockTransport();
		savedRecords = [];
	});

	it("на /start открывает меню ровно из 2 пунктов: Пожелание и Инструкция (web_app при https URL)", async () => {
		const bot = new BakeCostFeedbackBot({
			transport: mock.transport,
			miniAppUrl: "https://bakecost.example.com/guide",
		});

		await bot.handleUpdate({
			update_id: 1,
			message: {
				message_id: 10,
				date: 1733040000,
				chat: { id: 1001, type: "private" },
				from: { id: 1001, first_name: "Анна", username: "anna_cake" },
				text: "/start",
			},
		});

		expect(mock.sendMessage).toHaveBeenCalledTimes(1);
		const call = mock.sendMessage.mock.calls[0]?.[0];
		expect(call?.chat_id).toBe(1001);
		expect(call?.reply_markup?.inline_keyboard).toHaveLength(2);
		expect(call?.reply_markup?.inline_keyboard[0]?.[0]).toEqual({
			text: "1. Оставить пожелание по работе бота",
			callback_data: CALLBACK_FEEDBACK_START,
		});
		expect(call?.reply_markup?.inline_keyboard[1]?.[0]).toEqual({
			text: "2. Инструкция (Мини-приложение)",
			web_app: { url: "https://bakecost.example.com/guide" },
		});
	});

	it("при отсутствии https URL для Mini App использует безопасный fallback-callback", () => {
		expect(isValidHttpsUrl("http://localhost:4173")).toBe(false);
		expect(isValidHttpsUrl("https://example.com")).toBe(true);

		const markup = buildMainMenuMarkup("http://127.0.0.1:4173");
		expect(markup.inline_keyboard[1]?.[0]?.callback_data).toBe(
			CALLBACK_GUIDE_FALLBACK,
		);
	});

	it("Вариант 1: при нажатии на «Оставить пожелание» создаёт отдельную ветку-чат в боте и даёт кнопку перехода", async () => {
		const bot = new BakeCostFeedbackBot({
			transport: mock.transport,
			botUsername: "Bake_inform_bot",
		});

		await bot.handleUpdate({
			update_id: 2,
			callback_query: {
				id: "cb-topic-1",
				from: { id: 2002, first_name: "Ольга" },
				message: {
					message_id: 11,
					date: 1733040010,
					chat: { id: 2002, type: "private" },
				},
				data: CALLBACK_FEEDBACK_START,
			},
		});

		expect(mock.createForumTopic).toHaveBeenCalledWith({
			chat_id: 2002,
			name: "💬 Пожелания BakeCost Pro",
			icon_color: 16478047,
		});
		expect(mock.sendMessage).toHaveBeenCalledTimes(2);
		expect(mock.sendMessage.mock.calls[0]?.[0]?.message_thread_id).toBe(101);
		expect(
			mock.sendMessage.mock.calls[1]?.[0]?.reply_markup
				?.inline_keyboard[0]?.[0],
		).toEqual({
			text: "💬 Перейти в отдельный чат пожеланий",
			url: "https://t.me/Bake_inform_bot/101",
		});
	});

	it("если Threaded Mode еще не включён в BotFather, мягко переходит в обычный диалог без падения", async () => {
		mock = createMockTransport({ failPrivateForumTopic: true });
		const bot = new BakeCostFeedbackBot({
			transport: mock.transport,
		});

		await bot.handleUpdate({
			update_id: 2,
			callback_query: {
				id: "cb-1",
				from: { id: 2002, first_name: "Ольга" },
				message: {
					message_id: 11,
					date: 1733040010,
					chat: { id: 2002, type: "private" },
				},
				data: CALLBACK_FEEDBACK_START,
			},
		});

		expect(mock.answerCallbackQuery).toHaveBeenCalledWith("cb-1");
		expect(bot.isAwaitingFeedback(2002)).toBe(true);
		expect(mock.sendMessage.mock.calls[0]?.[0]?.text).toContain(
			"одно фото без текста отправить нельзя",
		);
	});

	it("Вариант 2: при пожелании создаёт отдельный тикет-чат в группе поддержки и пересылает ответ разработчика обратно кондитеру", async () => {
		const threadStore = new InMemoryThreadStore();
		const bot = new BakeCostFeedbackBot({
			transport: mock.transport,
			botUsername: "Bake_inform_bot",
			supportGroupId: "-100777888999",
			threadStore,
			onFeedbackSaved: (rec) => {
				savedRecords.push(rec);
			},
		});

		// 1. Пользователь нажимает "Оставить пожелание" -> создаётся ветка 101 в боте
		await bot.handleUpdate({
			update_id: 10,
			callback_query: {
				id: "cb-start-ticket",
				from: { id: 3003, first_name: "Мария", username: "mari_tort" },
				message: {
					message_id: 12,
					date: 1733040020,
					chat: { id: 3003, type: "private" },
				},
				data: CALLBACK_FEEDBACK_START,
			},
		});

		// 2. Пользователь пишет в созданную ветку 101 -> в группе -100777888999 создаётся тикет-тема 102
		await bot.handleUpdate({
			update_id: 11,
			message: {
				message_id: 13,
				message_thread_id: 101,
				date: 1733040030,
				chat: { id: 3003, type: "private" },
				from: { id: 3003, first_name: "Мария", username: "mari_tort" },
				text: "Сделайте тёмный шоколад по умолчанию!",
			},
		});

		expect(savedRecords).toHaveLength(1);
		expect(savedRecords[0]).toMatchObject({
			chatId: 3003,
			userThreadId: 101,
			adminTopicThreadId: 102,
			text: "Сделайте тёмный шоколад по умолчанию!",
		});

		const ticketForward = mock.sendMessage.mock.calls.find(
			(call) => call[0].chat_id === "-100777888999",
		)?.[0];
		expect(ticketForward?.message_thread_id).toBe(102);
		expect(ticketForward?.text).toContain(
			"Сделайте тёмный шоколад по умолчанию!",
		);

		// 3. Разработчик отвечает внутри тикет-чата 102 -> ответ улетает Марии в её отдельную ветку 101
		await bot.handleUpdate({
			update_id: 12,
			message: {
				message_id: 14,
				message_thread_id: 102,
				date: 1733040040,
				chat: {
					id: -100777888999,
					type: "supergroup",
					title: "Поддержка BakeCost",
				},
				from: { id: 777, first_name: "Влад", is_bot: false },
				text: "Отличная идея, добавим в ближайшем обновлении!",
			},
		});

		const replyToBaker = mock.sendMessage.mock.calls.at(-1)?.[0];
		expect(replyToBaker).toMatchObject({
			chat_id: 3003,
			message_thread_id: 101,
			text: "💌 Ответ команды BakeCost Pro:\n\nОтличная идея, добавим в ближайшем обновлении!",
		});
	});

	it("принимает фото С текстовой подписью (caption) и пересылает админу через sendPhoto", async () => {
		mock = createMockTransport({ failPrivateForumTopic: true });
		const bot = new BakeCostFeedbackBot({
			transport: mock.transport,
			adminChatId: "999999",
			onFeedbackSaved: (rec) => {
				savedRecords.push(rec);
			},
		});

		await bot.handleUpdate({
			update_id: 5,
			callback_query: {
				id: "cb-3",
				from: { id: 4004, first_name: "Ирина" },
				message: {
					message_id: 20,
					date: 1733040040,
					chat: { id: 4004, type: "private" },
				},
				data: CALLBACK_FEEDBACK_START,
			},
		});

		await bot.handleUpdate({
			update_id: 6,
			message: {
				message_id: 21,
				date: 1733040050,
				chat: { id: 4004, type: "private" },
				from: { id: 4004, first_name: "Ирина" },
				photo: [
					{ file_id: "small-1", file_unique_id: "u1", width: 90, height: 90 },
					{
						file_id: "large-1",
						file_unique_id: "u2",
						width: 1280,
						height: 720,
					},
				],
				caption: "На экране заказов кнопка чуть съехала вниз",
			},
		});

		expect(savedRecords).toHaveLength(1);
		expect(savedRecords[0]).toMatchObject({
			photoFileId: "large-1",
			text: "На экране заказов кнопка чуть съехала вниз",
		});
		expect(mock.sendPhoto).toHaveBeenCalledWith({
			chat_id: "999999",
			photo: "large-1",
			caption: expect.stringContaining(
				"На экране заказов кнопка чуть съехала вниз",
			),
		});
	});

	it("ОТКЛОНЯЕТ фото БЕЗ текстовой подписи и просит дописать комментарий", async () => {
		const bot = new BakeCostFeedbackBot({
			transport: mock.transport,
			adminChatId: "999999",
			onFeedbackSaved: (rec) => {
				savedRecords.push(rec);
			},
		});

		await bot.handleUpdate({
			update_id: 7,
			callback_query: {
				id: "cb-4",
				from: { id: 5005, first_name: "Елена" },
				message: {
					message_id: 30,
					date: 1733040060,
					chat: { id: 5005, type: "private" },
				},
				data: CALLBACK_FEEDBACK_START,
			},
		});

		await bot.handleUpdate({
			update_id: 8,
			message: {
				message_id: 31,
				message_thread_id: 101,
				date: 1733040070,
				chat: { id: 5005, type: "private" },
				from: { id: 5005, first_name: "Елена" },
				photo: [
					{
						file_id: "only-photo",
						file_unique_id: "u3",
						width: 800,
						height: 600,
					},
				],
				caption: "   ",
			},
		});

		expect(savedRecords).toHaveLength(0);
		expect(mock.sendPhoto).not.toHaveBeenCalled();
		const lastReply = mock.sendMessage.mock.calls.at(-1)?.[0];
		expect(lastReply?.text).toContain(
			"Только фото без текста отправить нельзя",
		);
		expect(lastReply?.message_thread_id).toBe(101);
	});

	it("возвращает в главное меню по нажатию callback Назад в меню", async () => {
		const bot = new BakeCostFeedbackBot({
			transport: mock.transport,
			miniAppUrl: "https://bakecost.example.com/guide",
		});

		await bot.handleUpdate({
			update_id: 9,
			callback_query: {
				id: "cb-back",
				from: { id: 6006, first_name: "Светлана" },
				message: {
					message_id: 40,
					date: 1733040080,
					chat: { id: 6006, type: "private" },
				},
				data: CALLBACK_MENU_SHOW,
			},
		});

		const reply = mock.sendMessage.mock.calls.at(-1)?.[0];
		expect(reply?.reply_markup?.inline_keyboard).toHaveLength(2);
	});

	it("если в группе поддержки ещё не включены «Темы», пересылает пожелание в общий чат группы с подсказкой", async () => {
		mock = createMockTransport({ failGroupForumTopic: true });
		const bot = new BakeCostFeedbackBot({
			transport: mock.transport,
			supportGroupId: "-1005697635615",
		});

		await bot.handleUpdate({
			update_id: 13,
			callback_query: {
				id: "cb-group-fallback",
				from: { id: 7007, first_name: "Дарья" },
				message: {
					message_id: 50,
					date: 1733040090,
					chat: { id: 7007, type: "private" },
				},
				data: CALLBACK_FEEDBACK_START,
			},
		});

		await bot.handleUpdate({
			update_id: 14,
			message: {
				message_id: 51,
				message_thread_id: 101,
				date: 1733040095,
				chat: { id: 7007, type: "private" },
				from: { id: 7007, first_name: "Дарья" },
				text: "Проверка пересылки в группу",
			},
		});

		const groupMsg = mock.sendMessage.mock.calls.find(
			(call) => call[0].chat_id === "-1005697635615",
		)?.[0];
		expect(groupMsg?.text).toContain("Проверка пересылки в группу");
		expect(groupMsg?.text).toContain("включите «Темы» в группе");
	});

	describe("Закрытый альфа-тест (/start alpha): фильтр, лист ожидания iOS, выдача и отзыв ключей", () => {
		it("отправляет владельцев iPhone в лист ожидания iOS без спама админу", async () => {
			const alphaStore = new InMemoryAlphaPoolStore();
			const bot = new BakeCostFeedbackBot({
				transport: mock.transport,
				supportGroupId: "-100999",
				alphaStore,
			});

			await bot.handleUpdate({
				update_id: 20,
				message: {
					message_id: 1,
					date: 1733040100,
					chat: { id: 8001, type: "private" },
					from: { id: 8001, first_name: "Мария", username: "maria_ios" },
					text: "/start alpha",
				},
			});

			await bot.handleUpdate({
				update_id: 21,
				callback_query: {
					id: "cb-ios",
					from: { id: 8001, first_name: "Мария", username: "maria_ios" },
					message: {
						message_id: 2,
						date: 1733040105,
						chat: { id: 8001, type: "private" },
					},
					data: CALLBACK_ALPHA_PLAT_IPHONE,
				},
			});

			expect(alphaStore.getApplication(8001)?.decision).toBe("waitlist_ios");
			expect(alphaStore.getSummary().iosWaitlist).toBe(1);
			const adminCalls = mock.sendMessage.mock.calls.filter(
				(c) => c[0].chat_id === "-100999",
			);
			expect(adminCalls).toHaveLength(0);
		});

		it("отсекает кандидатов с потоком < 3 заказов/нед и тех, кто не принял правило 7 дней", async () => {
			const alphaStore = new InMemoryAlphaPoolStore();
			const bot = new BakeCostFeedbackBot({
				transport: mock.transport,
				supportGroupId: "-100999",
				alphaStore,
			});

			// Кандидат 1: < 3 заказов/нед
			await bot.handleUpdate({
				update_id: 30,
				message: {
					message_id: 1,
					date: 1733040110,
					chat: { id: 8002, type: "private" },
					from: { id: 8002, first_name: "Алина" },
					text: "/start alpha",
				},
			});
			await bot.handleUpdate({
				update_id: 31,
				callback_query: {
					id: "cb-vol-1",
					from: { id: 8002, first_name: "Алина" },
					message: {
						message_id: 2,
						date: 1733040111,
						chat: { id: 8002, type: "private" },
					},
					data: CALLBACK_ALPHA_PLAT_ANDROID,
				},
			});
			await bot.handleUpdate({
				update_id: 32,
				callback_query: {
					id: "cb-vol-2",
					from: { id: 8002, first_name: "Алина" },
					message: {
						message_id: 3,
						date: 1733040112,
						chat: { id: 8002, type: "private" },
					},
					data: CALLBACK_ALPHA_VOL_LT3,
				},
			});
			expect(alphaStore.getApplication(8002)?.decision).toBe("rejected_volume");

			// Кандидат 2: не принял правило 7 дней
			await bot.handleUpdate({
				update_id: 33,
				callback_query: {
					id: "cb-r-1",
					from: { id: 8003, first_name: "Света" },
					message: {
						message_id: 4,
						date: 1733040113,
						chat: { id: 8003, type: "private" },
					},
					data: CALLBACK_ALPHA_VOL_GTE3,
				},
			});
			await bot.handleUpdate({
				update_id: 34,
				callback_query: {
					id: "cb-r-2",
					from: { id: 8003, first_name: "Света" },
					message: {
						message_id: 5,
						date: 1733040114,
						chat: { id: 8003, type: "private" },
					},
					data: CALLBACK_ALPHA_METH_EXCEL,
				},
			});
			await bot.handleUpdate({
				update_id: 35,
				callback_query: {
					id: "cb-r-3",
					from: { id: 8003, first_name: "Света" },
					message: {
						message_id: 6,
						date: 1733040115,
						chat: { id: 8003, type: "private" },
					},
					data: CALLBACK_ALPHA_RULES_DECLINE,
				},
			});
			expect(alphaStore.getApplication(8003)?.decision).toBe("rejected_rules");
		});

		it("проводит подходящего кандидата до одобрения админом, выдает CHEF-2026-01 и позволяет отозвать ключ в 1 клик", async () => {
			const alphaStore = new InMemoryAlphaPoolStore();
			const bot = new BakeCostFeedbackBot({
				transport: mock.transport,
				supportGroupId: "-100999",
				apkDownloadUrl: "https://example.com/bakecost.apk",
				foundingChefsChatUrl: "https://t.me/+FoundingChefsInvite",
				alphaStore,
			});

			const candidate = {
				id: 8004,
				first_name: "Елена",
				username: "elena_cake",
			};
			await bot.handleUpdate({
				update_id: 40,
				message: {
					message_id: 10,
					date: 1733040200,
					chat: { id: 8004, type: "private" },
					from: candidate,
					text: "/alpha",
				},
			});
			await bot.handleUpdate({
				update_id: 41,
				callback_query: {
					id: "cb-ok-1",
					from: candidate,
					message: {
						message_id: 11,
						date: 1733040201,
						chat: { id: 8004, type: "private" },
					},
					data: CALLBACK_ALPHA_PLAT_ANDROID,
				},
			});
			await bot.handleUpdate({
				update_id: 42,
				callback_query: {
					id: "cb-ok-2",
					from: candidate,
					message: {
						message_id: 12,
						date: 1733040202,
						chat: { id: 8004, type: "private" },
					},
					data: CALLBACK_ALPHA_VOL_GTE3,
				},
			});
			await bot.handleUpdate({
				update_id: 43,
				callback_query: {
					id: "cb-ok-3",
					from: candidate,
					message: {
						message_id: 13,
						date: 1733040203,
						chat: { id: 8004, type: "private" },
					},
					data: CALLBACK_ALPHA_METH_NOTEBOOK,
				},
			});
			await bot.handleUpdate({
				update_id: 44,
				callback_query: {
					id: "cb-ok-4",
					from: candidate,
					message: {
						message_id: 14,
						date: 1733040204,
						chat: { id: 8004, type: "private" },
					},
					data: CALLBACK_ALPHA_RULES_ACCEPT,
				},
			});

			expect(alphaStore.getApplication(8004)?.decision).toBe("pending_admin");

			// Админ-карточка в группе поддержки с кнопкой одобрения
			const adminCard = mock.sendMessage.mock.calls.find(
				(c) => c[0].chat_id === "-100999",
			)?.[0];
			expect(adminCard?.text).toContain("Елена (@elena_cake, id=8004)");
			expect(
				adminCard?.reply_markup?.inline_keyboard[0]?.[0]?.callback_data,
			).toBe(`${CALLBACK_ALPHA_APPROVE_PREFIX}8004`);

			// Обычный пользователь НЕ может одобрить заявку
			await bot.handleUpdate({
				update_id: 45,
				callback_query: {
					id: "cb-hack",
					from: candidate,
					message: {
						message_id: 15,
						date: 1733040205,
						chat: { id: 8004, type: "private" },
					},
					data: `${CALLBACK_ALPHA_APPROVE_PREFIX}8004`,
				},
			});
			expect(alphaStore.getApplication(8004)?.decision).toBe("pending_admin");

			// Админ в группе поддержки одобряет заявку
			await bot.handleUpdate({
				update_id: 46,
				callback_query: {
					id: "cb-approve",
					from: { id: 999, first_name: "Основатель" },
					message: {
						message_id: 16,
						message_thread_id: 101,
						date: 1733040206,
						chat: { id: -100999, type: "supergroup" },
					},
					data: `${CALLBACK_ALPHA_APPROVE_PREFIX}8004`,
				},
			});

			expect(alphaStore.getApplication(8004)?.decision).toBe("approved");
			expect(alphaStore.getApplication(8004)?.assignedKey).toBe("CHEF-2026-01");

			// Кандидат получил ключ, обновлённую оферту (3 мес PRO + скидка), ссылку на APK и чат Founding Chefs
			const onboardingMsg = mock.sendMessage.mock.calls
				.filter((c) => c[0].chat_id === 8004)
				.at(-1)?.[0];
			expect(onboardingMsg?.text).toContain("CHEF-2026-01");
			expect(onboardingMsg?.text).toContain("3 месяца PRO бесплатно");
			expect(onboardingMsg?.text).not.toMatch(/пожизненный\s+PRO/i);
			expect(onboardingMsg?.text).toContain("https://example.com/bakecost.apk");
			expect(onboardingMsg?.text).toContain(
				"https://t.me/+FoundingChefsInvite",
			);

			// Команда /pool показывает статус пула, кнопку отзыва и кнопку начисления 3 мес PRO
			await bot.handleUpdate({
				update_id: 47,
				message: {
					message_id: 17,
					date: 1733040207,
					chat: { id: -100999, type: "supergroup" },
					from: { id: 999, first_name: "Основатель" },
					text: "/pool",
				},
			});
			const poolMsg = mock.sendMessage.mock.calls.at(-1)?.[0];
			expect(poolMsg?.text).toContain("Свободно мест: 14 из 15");
			expect(poolMsg?.text).toContain("CHEF-2026-01");
			expect(
				poolMsg?.reply_markup?.inline_keyboard[0]?.[0]?.callback_data,
			).toBe(`${CALLBACK_ALPHA_REVOKE_PREFIX}CHEF-2026-01`);
			expect(
				poolMsg?.reply_markup?.inline_keyboard[0]?.[1]?.callback_data,
			).toBe(`${CALLBACK_ALPHA_GRANT_PRO_PREFIX}CHEF-2026-01`);

			// Админ начисляет 3 мес PRO в 1 клик -> кандидат получает уведомление, pulse отдает +90д
			await bot.handleUpdate({
				update_id: 475,
				callback_query: {
					id: "cb-grant-pro",
					from: { id: 999, first_name: "Основатель" },
					message: {
						message_id: 17,
						date: 1733040207,
						chat: { id: -100999, type: "supergroup" },
					},
					data: `${CALLBACK_ALPHA_GRANT_PRO_PREFIX}CHEF-2026-01`,
				},
			});
			expect(alphaStore.getKeyRecord("CHEF-2026-01")?.rewardTier).toBe(
				"founding_chef_pro_3m",
			);
			const rewardUserMsg = mock.sendMessage.mock.calls
				.filter((c) => c[0].chat_id === 8004)
				.at(-1)?.[0];
			expect(rewardUserMsg?.text).toContain("3 месяца PRO бесплатно");

			// Админ включает режим «оставить как есть» (graceUnlocked)
			await bot.handleUpdate({
				update_id: 476,
				callback_query: {
					id: "cb-grace-unlock",
					from: { id: 999, first_name: "Основатель" },
					message: {
						message_id: 17,
						date: 1733040207,
						chat: { id: -100999, type: "supergroup" },
					},
					data: CALLBACK_ALPHA_GRACE_UNLOCK,
				},
			});
			expect(alphaStore.isGraceUnlocked()).toBe(true);

			// Админ нажимает кнопку отзыва в 1 клик
			await bot.handleUpdate({
				update_id: 48,
				callback_query: {
					id: "cb-revoke",
					from: { id: 999, first_name: "Основатель" },
					message: {
						message_id: 18,
						date: 1733040208,
						chat: { id: -100999, type: "supergroup" },
					},
					data: `${CALLBACK_ALPHA_REVOKE_PREFIX}CHEF-2026-01`,
				},
			});

			expect(alphaStore.getKeyRecord("CHEF-2026-01")?.status).toBe("revoked");
			expect(
				alphaStore.processPulse({ key: "CHEF-2026-01", deviceId: "any" })
					.status,
			).toBe("revoked");
		});
	});

	it("по deep-link /start feedback из приложения сразу открывает чат для пожеланий с кнопкой меню", async () => {
		const mock = createMockTransport({ failPrivateForumTopic: true });
		const bot = new BakeCostFeedbackBot({
			transport: mock.transport,
			miniAppUrl: "https://bakecost.ru/mini-app/",
		});

		await bot.handleUpdate({
			update_id: 90,
			message: {
				message_id: 901,
				date: 1733040300,
				chat: { id: 9001, type: "private" },
				from: { id: 9001, first_name: "Анна", username: "anna_bakes" },
				text: "/start feedback",
			},
		});

		expect(bot.isAwaitingFeedback(9001)).toBe(true);
		const msg = mock.sendMessage.mock.calls.at(-1)?.[0];
		expect(msg?.chat_id).toBe(9001);
		expect(msg?.text).toContain("Чат для ваших пожеланий открыт");
		expect(msg?.reply_markup?.inline_keyboard[0]?.[0]?.callback_data).toBe(
			CALLBACK_MENU_SHOW,
		);
	});
});
