import type { IncomingMessage, ServerResponse } from "node:http";
import type { AlphaPoolStore } from "./alpha-store.js";
import type { AlphaPulseInput } from "./bot-types.js";

const MAX_BODY_BYTES = 16 * 1024;

export interface BotHttpHandlerOptions {
	miniAppHtml: string;
	landingHtml?: string;
	alphaStore: AlphaPoolStore;
}

function sendJson(
	res: ServerResponse,
	statusCode: number,
	payload: unknown,
): void {
	res.writeHead(statusCode, {
		"Content-Type": "application/json; charset=utf-8",
		"Access-Control-Allow-Origin": "*",
		"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
		"Access-Control-Allow-Headers": "Content-Type",
	});
	res.end(JSON.stringify(payload));
}

function readRequestBody(req: IncomingMessage): Promise<string> {
	return new Promise((resolve, reject) => {
		const chunks: Buffer[] = [];
		let totalBytes = 0;

		req.on("data", (chunk: Buffer) => {
			totalBytes += chunk.length;
			if (totalBytes > MAX_BODY_BYTES) {
				reject(new Error("BODY_TOO_LARGE"));
				req.destroy();
				return;
			}
			chunks.push(chunk);
		});

		req.on("end", () => {
			resolve(Buffer.concat(chunks).toString("utf-8"));
		});

		req.on("error", (err) => {
			reject(err);
		});
	});
}

function isValidPulseInput(value: unknown): value is AlphaPulseInput {
	if (!value || typeof value !== "object") return false;
	const candidate = value as Partial<AlphaPulseInput>;
	return (
		typeof candidate.key === "string" &&
		candidate.key.trim().length > 0 &&
		typeof candidate.deviceId === "string" &&
		candidate.deviceId.trim().length > 0
	);
}

export function createBotHttpHandler(options: BotHttpHandlerOptions) {
	return async (req: IncomingMessage, res: ServerResponse): Promise<void> => {
		const pathname = (req.url ?? "/").split("?")[0] ?? "/";
		const method = (req.method ?? "GET").toUpperCase();

		if (method === "OPTIONS") {
			res.writeHead(204, {
				"Access-Control-Allow-Origin": "*",
				"Access-Control-Allow-Methods": "GET, POST, OPTIONS",
				"Access-Control-Allow-Headers": "Content-Type",
			});
			res.end();
			return;
		}

		if (pathname === "/health" && method === "GET") {
			sendJson(res, 200, { ok: true });
			return;
		}

		if (pathname === "/api/alpha/slots" && method === "GET") {
			const summary = options.alphaStore.getSummary();
			sendJson(res, 200, {
				total: summary.total,
				remaining: summary.available,
				taken: summary.total - summary.available,
			});
			return;
		}

		if (pathname === "/api/beta/pulse" && method === "POST") {
			try {
				const raw = await readRequestBody(req);
				const parsed = JSON.parse(raw) as unknown;
				if (!isValidPulseInput(parsed)) {
					sendJson(res, 400, {
						error: "Требуются непустые поля key и deviceId",
					});
					return;
				}
				const result = options.alphaStore.processPulse(parsed);
				sendJson(res, 200, result);
			} catch (err) {
				if (err instanceof Error && err.message === "BODY_TOO_LARGE") {
					sendJson(res, 413, { error: "Payload too large" });
					return;
				}
				sendJson(res, 400, { error: "Некорректный JSON" });
			}
			return;
		}

		if (
			(pathname === "/" || pathname === "/alpha") &&
			method === "GET" &&
			options.landingHtml
		) {
			res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
			res.end(options.landingHtml);
			return;
		}

		res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
		res.end(options.miniAppHtml);
	};
}
