import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const landingHtmlPath = path.resolve(currentDir, "../../../landing/index.html");

describe("Закрытый лендинг BakeCost Pro (landing/index.html)", () => {
	const html = readFileSync(landingHtmlPath, "utf-8");

	it("стерилен по 152-ФЗ: не содержит форм сбора ПДн, cookies и сторонних счётчиков аналитики", () => {
		expect(html).not.toMatch(/<form[\s>]/i);
		expect(html).not.toMatch(/<input[\s>]/i);
		expect(html).not.toContain("document.cookie");
		expect(html).not.toContain("mc.yandex.ru");
		expect(html).not.toContain("googletagmanager");
		expect(html).not.toContain("google-analytics");
	});

	it("соблюдает Serene UI (запрет #000000, тёплые токены #FAF7F2 / #34302B / #C4552D / #4E8657 и CTA >= 56px)", () => {
		expect(html).not.toContain("#000000");
		expect(html).toContain("#FAF7F2");
		expect(html).toContain("#34302B");
		expect(html).toContain("#C4552D");
		expect(html).toContain("#4E8657");
		expect(html).toContain("min-height: 56px");
	});

	it("ведёт заявки строго в Telegram-бота с параметром alpha и подгружает живой счётчик мест", () => {
		expect(html).toContain("https://t.me/Bake_inform_bot?start=alpha");
		expect(html).toContain("/api/alpha/slots");
		expect(html).toContain("2025–2026");
		expect(html).toContain("Кому точно НЕ подойдёт");
		expect(html).toContain("при неактивности 7 дней ключ аннулируется");
	});
});
