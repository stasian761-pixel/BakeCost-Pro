import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const miniAppPath = path.resolve(currentDir, "../../mini-app/index.html");
const html = readFileSync(miniAppPath, "utf-8");

describe("Telegram Mini App «Инструкция BakeCost Pro»", () => {
	it("содержит все 6 простых шагов инструкции с иллюстрациями экранов", () => {
		for (let step = 0; step < 6; step += 1) {
			expect(html).toContain(`data-slide="${step}"`);
			expect(html).toContain(`data-step="${step}"`);
		}

		expect(html).toContain("BakeCost Pro за 2 минуты");
		expect(html).toContain("Главный экран: всё под рукой");
		expect(html).toContain("Кладовая: меняете цену 1 раз");
		expect(html).toContain("Расчёт торта без потерь денег");
		expect(html).toContain("Пересчёт формы и целых яиц");
		expect(html).toContain("Заказы, красивая смета и QR СБП");
		expect(html).toContain("Руки в муке? Говорите голосом!");
	});

	it("соблюдает палитру Serene UI (запрет #000000, цвета #FAF7F2, #C4552D, #4E8657, #34302B)", () => {
		expect(html).not.toContain("#000000");
		expect(html).not.toContain("#000;");
		expect(html).toContain("#FAF7F2");
		expect(html).toContain("#C4552D");
		expect(html).toContain("#4E8657");
		expect(html).toContain("#34302B");
	});

	it("соблюдает эргономику мобильных кнопок (>= 48 px) и подключает Telegram WebApp SDK", () => {
		expect(html).toContain("https://telegram.org/js/telegram-web-app.js");
		expect(html).toContain("min-height: 48px");
		expect(html).toContain("min-height: 52px");
		expect(html).toContain("Вернуться в бот и написать пожелание");
	});

	it("не использует непонятный кондитерский сленг вроде «Скейлер»", () => {
		expect(html.toLowerCase()).not.toContain("скейлер");
		expect(html).toContain("Другой диаметр / форма");
	});
});
