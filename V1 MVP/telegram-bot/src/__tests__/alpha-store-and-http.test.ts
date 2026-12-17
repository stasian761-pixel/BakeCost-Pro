import { mkdtempSync, rmSync } from "node:fs";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
	ALPHA_CHEF_KEYS,
	ALPHA_MASTER_KEY,
	InMemoryAlphaPoolStore,
	JsonFileAlphaPoolStore,
} from "../alpha-store.js";
import { createBotHttpHandler } from "../http-server.js";
import { TelegramHttpClient } from "../telegram-api.js";

describe("AlphaPoolStore & HTTP Pulse API", () => {
	const tempDirs: string[] = [];

	afterEach(() => {
		for (const dir of tempDirs) {
			rmSync(dir, { recursive: true, force: true });
		}
		tempDirs.length = 0;
	});

	it("инициализирует ровно 15 доступных ключей и по очереди выдает их кандидатам (с идемпотентностью)", () => {
		const store = new InMemoryAlphaPoolStore();
		expect(ALPHA_CHEF_KEYS).toHaveLength(15);
		expect(store.getSummary().available).toBe(15);

		const first = store.assignNextAvailableKey(
			1001,
			"@anna",
			"Анна",
			"2026-12-01T10:00:00.000Z",
		);
		expect(first?.key).toBe("CHEF-2026-01");
		expect(first?.status).toBe("assigned");

		// Повторный вызов для того же chatId возвращает тот же ключ
		const duplicate = store.assignNextAvailableKey(1001, "@anna", "Анна");
		expect(duplicate?.key).toBe("CHEF-2026-01");
		expect(store.getSummary().available).toBe(14);
	});

	it("привязывает ключ к первому deviceId, отклоняет чужой deviceId и уважает отзыв ключа", () => {
		const store = new InMemoryAlphaPoolStore();
		store.assignNextAvailableKey(1002, "@olga", "Ольга");

		// Первый пульс привязывает deviceId
		const res1 = store.processPulse(
			{
				key: "CHEF-2026-01",
				deviceId: "device-A",
				stats: {
					dessertsCount: 3,
					ordersCount: 2,
					lastActiveAt: "2026-12-05T12:00:00.000Z",
				},
			},
			"2026-12-05T12:00:00.000Z",
		);
		expect(res1.status).toBe("active");
		expect(store.getKeyRecord("CHEF-2026-01")?.dessertsCount).toBe(3);

		// Попытка активировать тот же ключ с другого телефона -> device_mismatch
		const resMismatch = store.processPulse({
			key: "CHEF-2026-01",
			deviceId: "device-B",
		});
		expect(resMismatch.status).toBe("device_mismatch");

		// Отзыв ключа в 1 клик -> revoked даже для родного устройства
		store.revokeKey("CHEF-2026-01", "7 дней без отчёта");
		const resRevoked = store.processPulse({
			key: "CHEF-2026-01",
			deviceId: "device-A",
		});
		expect(resRevoked.status).toBe("revoked");

		// Мастер-ключ не блокируется
		expect(
			store.processPulse({ key: ALPHA_MASTER_KEY, deviceId: "owner-phone" })
				.status,
		).toBe("active");
	});

	it("определяет ключи без активности >= 7 дней в summary.staleKeys и сохраняет состояние в JSON", () => {
		const tempDir = mkdtempSync(path.join(tmpdir(), "bakecost-alpha-"));
		tempDirs.push(tempDir);
		const filePath = path.join(tempDir, "alpha-pool.json");

		const store1 = new JsonFileAlphaPoolStore(filePath);
		store1.assignNextAvailableKey(
			2001,
			"@kate",
			"Катя",
			"2026-12-01T10:00:00.000Z",
		);
		store1.assignNextAvailableKey(
			2002,
			"@lena",
			"Лена",
			"2026-12-08T10:00:00.000Z",
		);

		// Перезагружаем с диска
		const store2 = new JsonFileAlphaPoolStore(filePath);
		const summary = store2.getSummary(Date.parse("2026-12-09T12:00:00.000Z"));
		expect(summary.assigned).toBe(2);
		expect(summary.available).toBe(13);
		expect(summary.staleKeys).toEqual(["CHEF-2026-01"]);
	});

	it("HTTP-сервер обслуживает /health, GET /api/alpha/slots и POST /api/beta/pulse", async () => {
		const store = new InMemoryAlphaPoolStore();
		store.assignNextAvailableKey(3001, "@irina", "Ирина");

		const server = http.createServer(
			createBotHttpHandler({
				miniAppHtml: "<html><body>MiniApp</body></html>",
				landingHtml: "<html><body>Landing</body></html>",
				alphaStore: store,
			}),
		);

		await new Promise<void>((resolve) => {
			server.listen(0, "127.0.0.1", () => resolve());
		});

		try {
			const port = (server.address() as AddressInfo).port;
			const baseUrl = `http://127.0.0.1:${port}`;

			const landingRes = await fetch(`${baseUrl}/`);
			expect(landingRes.status).toBe(200);
			expect(await landingRes.text()).toContain("Landing");

			const miniAppRes = await fetch(`${baseUrl}/mini-app/`);
			expect(miniAppRes.status).toBe(200);
			expect(await miniAppRes.text()).toContain("MiniApp");

			const healthRes = await fetch(`${baseUrl}/health`);
			expect(healthRes.status).toBe(200);
			expect(await healthRes.json()).toEqual({ ok: true });

			const slotsRes = await fetch(`${baseUrl}/api/alpha/slots`);
			expect(slotsRes.status).toBe(200);
			expect(await slotsRes.json()).toEqual({
				total: 15,
				remaining: 14,
				taken: 1,
			});

			const pulseOk = await fetch(`${baseUrl}/api/beta/pulse`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					key: "CHEF-2026-01",
					deviceId: "pixel-7",
					stats: { dessertsCount: 5, ordersCount: 2 },
				}),
			});
			expect(pulseOk.status).toBe(200);
			expect(await pulseOk.json()).toEqual({ status: "active" });

			const pulseMismatch = await fetch(`${baseUrl}/api/beta/pulse`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					key: "CHEF-2026-01",
					deviceId: "other-phone",
				}),
			});
			expect(pulseMismatch.status).toBe(200);
			expect(await pulseMismatch.json()).toEqual({ status: "device_mismatch" });

			const badReq = await fetch(`${baseUrl}/api/beta/pulse`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({ key: "" }),
			});
			expect(badReq.status).toBe(400);

			// Начисление 3 месяцев PRO и снятие лимита (graceUnlocked) через пульс
			const rewarded = store.grantProReward(
				"CHEF-2026-01",
				90,
				"2026-12-17T00:00:00.000Z",
			);
			expect(rewarded?.rewardTier).toBe("founding_chef_pro_3m");
			store.setGraceUnlocked(true);

			const pulseRewarded = await fetch(`${baseUrl}/api/beta/pulse`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					key: "CHEF-2026-01",
					deviceId: "pixel-7",
				}),
			});
			expect(pulseRewarded.status).toBe(200);
			expect(await pulseRewarded.json()).toEqual({
				status: "active",
				rewardTier: "founding_chef_pro_3m",
				expiresAt: "2027-03-17T00:00:00.000Z",
				graceUnlocked: true,
			});

			// Отозванный ключ остаётся revoked и не получает graceUnlocked / reward
			store.revokeKey("CHEF-2026-01", "Тестовый отзыв");
			const pulseRevoked = await fetch(`${baseUrl}/api/beta/pulse`, {
				method: "POST",
				headers: { "Content-Type": "application/json" },
				body: JSON.stringify({
					key: "CHEF-2026-01",
					deviceId: "pixel-7",
				}),
			});
			expect(pulseRevoked.status).toBe(200);
			expect(await pulseRevoked.json()).toEqual({ status: "revoked" });
		} finally {
			await new Promise<void>((resolve) => server.close(() => resolve()));
		}
	});

	it("TelegramHttpClient поддерживает кастомный TELEGRAM_API_BASE_URL (реверс-прокси)", async () => {
		const fetchCalls: string[] = [];
		const originalFetch = globalThis.fetch;
		globalThis.fetch = (async (input: string | URL | Request) => {
			fetchCalls.push(String(input));
			return new Response(
				JSON.stringify({ ok: true, result: { id: 1, first_name: "Bot" } }),
				{ status: 200, headers: { "Content-Type": "application/json" } },
			);
		}) as typeof fetch;

		try {
			const client = new TelegramHttpClient(
				"123:TOKEN",
				"https://tg-proxy.example.com/",
			);
			const me = await client.getMe();
			expect(me.id).toBe(1);
			expect(fetchCalls[0]).toBe(
				"https://tg-proxy.example.com/bot123:TOKEN/getMe",
			);
		} finally {
			globalThis.fetch = originalFetch;
		}
	});
});
