import "dotenv/config";
import { appendFileSync, existsSync, readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Tunnel, bin, install } from "cloudflared";
import { type AlphaPoolStore, JsonFileAlphaPoolStore } from "./alpha-store.js";
import { BakeCostFeedbackBot, isValidHttpsUrl } from "./bot-handler.js";
import type { FeedbackRecord } from "./bot-types.js";
import { createBotHttpHandler } from "./http-server.js";
import { TelegramHttpClient } from "./telegram-api.js";
import { JsonFileThreadStore } from "./thread-store.js";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const miniAppHtmlPath = path.resolve(currentDir, "../mini-app/index.html");
const landingHtmlPath = path.resolve(currentDir, "../../landing/index.html");
const feedbackLogPath = path.resolve(currentDir, "../feedback-log.jsonl");
const threadStorePath = path.resolve(currentDir, "../thread-mappings.json");
const alphaPoolStorePath = path.resolve(currentDir, "../alpha-pool.json");

function startBotHttpServer(
	port: number,
	alphaStore: AlphaPoolStore,
): Promise<http.Server> {
	const htmlContent = readFileSync(miniAppHtmlPath, "utf-8");
	const landingContent = existsSync(landingHtmlPath)
		? readFileSync(landingHtmlPath, "utf-8")
		: undefined;
	const handler = createBotHttpHandler({
		miniAppHtml: htmlContent,
		landingHtml: landingContent,
		alphaStore,
	});

	const server = http.createServer((req, res) => {
		void handler(req, res);
	});

	return new Promise((resolve) => {
		server.listen(port, "127.0.0.1", () => {
			console.log(
				`[Server] HTTP сервер (MiniApp + /api/beta/pulse + /api/alpha/slots) доступен на http://127.0.0.1:${port}`,
			);
			resolve(server);
		});
	});
}

async function resolvePublicMiniAppUrl(
	port: number,
	configuredUrl: string,
): Promise<string> {
	if (isValidHttpsUrl(configuredUrl)) {
		return configuredUrl.trim();
	}

	console.log(
		"[Tunnel] Загружаю/проверяю cloudflared и поднимаю HTTPS-туннель для Mini App...",
	);
	await install(bin, {});
	const tunnel = Tunnel.quick(`http://127.0.0.1:${port}`);

	const tunnelUrl = await new Promise<string>((resolve, reject) => {
		const timeout = setTimeout(() => {
			reject(new Error("Таймаут ожидания URL от cloudflared (30 с)"));
		}, 30_000);

		tunnel.once("url", (url: string) => {
			clearTimeout(timeout);
			resolve(url);
		});
		tunnel.once("error", (err: Error) => {
			clearTimeout(timeout);
			reject(err);
		});
	});

	await new Promise<void>((resolve) => {
		const timeout = setTimeout(resolve, 10_000);
		tunnel.once("connected", () => {
			clearTimeout(timeout);
			resolve();
		});
	});

	console.log(`[Tunnel] Публичный HTTPS-адрес: ${tunnelUrl}`);
	return tunnelUrl;
}

async function main(): Promise<void> {
	const token = process.env.TELEGRAM_BOT_TOKEN ?? "";
	const apiBaseUrl =
		process.env.TELEGRAM_API_BASE_URL?.trim() || "https://api.telegram.org";
	const configuredMiniAppUrl = process.env.MINI_APP_URL ?? "";
	const adminChatId = process.env.ADMIN_CHAT_ID ?? "";
	const supportGroupId = process.env.SUPPORT_GROUP_ID ?? "";
	const apkDownloadUrl = process.env.APK_DOWNLOAD_URL ?? "";
	const foundingChefsChatUrl = process.env.FOUNDING_CHEFS_CHAT_URL ?? "";
	const miniAppPort = Number(process.env.MINI_APP_PORT ?? "4173");

	if (!token.trim()) {
		throw new Error("TELEGRAM_BOT_TOKEN не задан в telegram-bot/.env");
	}

	const alphaStore = new JsonFileAlphaPoolStore(alphaPoolStorePath);
	await startBotHttpServer(miniAppPort, alphaStore);

	let resolvedMiniAppUrl = configuredMiniAppUrl;
	try {
		resolvedMiniAppUrl = await resolvePublicMiniAppUrl(
			miniAppPort,
			configuredMiniAppUrl,
		);
	} catch (tunnelErr) {
		console.warn(
			"[Tunnel Warning] Не удалось поднять HTTPS-туннель, кнопка Инструкция будет в fallback-режиме:",
			tunnelErr,
		);
	}

	const client = new TelegramHttpClient(token, apiBaseUrl);
	const me = await client.getMe();
	await client.setMyCommands();

	const threadStore = new JsonFileThreadStore(threadStorePath);

	const bot = new BakeCostFeedbackBot({
		transport: client,
		botUsername: me.username,
		miniAppUrl: resolvedMiniAppUrl,
		adminChatId,
		supportGroupId,
		apkDownloadUrl,
		foundingChefsChatUrl,
		threadStore,
		alphaStore,
		onFeedbackSaved: (record: FeedbackRecord) => {
			appendFileSync(feedbackLogPath, `${JSON.stringify(record)}\n`, "utf-8");
			console.log(
				`[Feedback] Сохранено от ${record.firstName} (${record.username}, id=${record.chatId}, ticketTopic=${record.adminTopicThreadId ?? "none"}): ${record.text}`,
			);
		},
	});

	console.log(
		`[Bot] @${me.username ?? "Bake_inform_bot"} готов и слушает сообщения (long polling)...`,
	);

	let offset = 0;
	// eslint-disable-next-line no-constant-condition
	while (true) {
		try {
			const updates = await client.getUpdates(offset, 25);
			for (const update of updates) {
				offset = update.update_id + 1;
				await bot.handleUpdate(update);
			}
		} catch (error) {
			console.error("[Bot Polling Error]", error);
			await new Promise((resolve) => setTimeout(resolve, 3000));
		}
	}
}

main().catch((error) => {
	console.error("[Fatal]", error);
	process.exit(1);
});
