import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type {
	AlphaApplicationRecord,
	AlphaKeyRecord,
	AlphaPoolSnapshot,
	AlphaPulseInput,
	AlphaPulseResult,
} from "./bot-types.js";

export const ALPHA_CHEF_KEYS: readonly string[] = Array.from(
	{ length: 15 },
	(_, index) => `CHEF-2026-${String(index + 1).padStart(2, "0")}`,
);

export const ALPHA_MASTER_KEY = "BAKE-CHEF-PRO";
export const INACTIVE_THRESHOLD_DAYS = 7;
export const PRO_REWARD_DAYS = 90;

export interface AlphaPoolSummary {
	total: number;
	available: number;
	assigned: number;
	revoked: number;
	proGranted: number;
	graceUnlocked: boolean;
	iosWaitlist: number;
	staleKeys: string[];
	records: AlphaKeyRecord[];
}

export interface AlphaPoolStore {
	getApplication(chatId: number): AlphaApplicationRecord | undefined;
	saveApplication(application: AlphaApplicationRecord): void;
	getKeyRecord(key: string): AlphaKeyRecord | undefined;
	assignNextAvailableKey(
		chatId: number,
		username: string,
		firstName: string,
		nowIso?: string,
	): AlphaKeyRecord | null;
	revokeKey(
		key: string,
		reason?: string,
		nowIso?: string,
	): AlphaKeyRecord | null;
	grantProReward(
		key: string,
		days?: number,
		nowIso?: string,
	): AlphaKeyRecord | null;
	setGraceUnlocked(unlocked: boolean): boolean;
	isGraceUnlocked(): boolean;
	processPulse(input: AlphaPulseInput, nowIso?: string): AlphaPulseResult;
	getSummary(nowMs?: number): AlphaPoolSummary;
}

function createInitialKeys(): Record<string, AlphaKeyRecord> {
	const keys: Record<string, AlphaKeyRecord> = {};
	for (const key of ALPHA_CHEF_KEYS) {
		keys[key] = {
			key,
			status: "available",
			dessertsCount: 0,
			ordersCount: 0,
		};
	}
	return keys;
}

export class InMemoryAlphaPoolStore implements AlphaPoolStore {
	private readonly keys = new Map<string, AlphaKeyRecord>();
	private readonly applications = new Map<number, AlphaApplicationRecord>();
	private graceUnlocked = false;

	constructor(initial?: AlphaPoolSnapshot) {
		const defaults = createInitialKeys();
		for (const [k, v] of Object.entries(defaults)) {
			this.keys.set(k, v);
		}
		if (initial?.keys) {
			for (const [k, v] of Object.entries(initial.keys)) {
				this.keys.set(k, { ...v, key: k });
			}
		}
		if (initial?.applications) {
			for (const [chatIdKey, app] of Object.entries(initial.applications)) {
				this.applications.set(Number(chatIdKey), app);
			}
		}
		this.graceUnlocked = initial?.graceUnlocked === true;
	}

	getApplication(chatId: number): AlphaApplicationRecord | undefined {
		return this.applications.get(chatId);
	}

	saveApplication(application: AlphaApplicationRecord): void {
		this.applications.set(application.chatId, application);
	}

	getKeyRecord(key: string): AlphaKeyRecord | undefined {
		const normalized = key.trim().toUpperCase();
		return this.keys.get(normalized);
	}

	assignNextAvailableKey(
		chatId: number,
		username: string,
		firstName: string,
		nowIso = new Date().toISOString(),
	): AlphaKeyRecord | null {
		// Идемпотентность: если у пользователя уже есть активный выданный ключ, возвращаем его
		for (const key of ALPHA_CHEF_KEYS) {
			const existing = this.keys.get(key);
			if (
				existing &&
				existing.status === "assigned" &&
				existing.assignedToChatId === chatId
			) {
				return existing;
			}
		}

		for (const key of ALPHA_CHEF_KEYS) {
			const candidate = this.keys.get(key);
			if (candidate && candidate.status === "available") {
				const updated: AlphaKeyRecord = {
					...candidate,
					status: "assigned",
					assignedToChatId: chatId,
					assignedUsername: username,
					assignedFirstName: firstName,
					assignedAt: nowIso,
				};
				this.keys.set(key, updated);
				return updated;
			}
		}

		return null;
	}

	revokeKey(
		key: string,
		reason = "Отозвано администратором из-за неактивности",
		nowIso = new Date().toISOString(),
	): AlphaKeyRecord | null {
		const normalized = key.trim().toUpperCase();
		const existing = this.keys.get(normalized);
		if (!existing) {
			return null;
		}

		const updated: AlphaKeyRecord = {
			...existing,
			status: "revoked",
			revokedAt: nowIso,
			revokeReason: reason,
		};
		this.keys.set(normalized, updated);
		return updated;
	}

	grantProReward(
		key: string,
		days = PRO_REWARD_DAYS,
		nowIso = new Date().toISOString(),
	): AlphaKeyRecord | null {
		const normalized = key.trim().toUpperCase();
		const existing = this.keys.get(normalized);
		if (!existing || existing.status === "revoked") {
			return null;
		}

		const nowMs = Date.parse(nowIso);
		const safeBaseMs = Number.isFinite(nowMs) ? nowMs : Date.now();
		const safeDays = Math.max(1, Math.floor(days));
		const candidateExpiryMs = safeBaseMs + safeDays * 24 * 60 * 60 * 1000;
		const existingExpiryMs = existing.proExpiresAt
			? Date.parse(existing.proExpiresAt)
			: Number.NaN;
		const finalExpiryMs =
			Number.isFinite(existingExpiryMs) && existingExpiryMs > candidateExpiryMs
				? existingExpiryMs
				: candidateExpiryMs;

		const updated: AlphaKeyRecord = {
			...existing,
			status: existing.status === "available" ? "assigned" : existing.status,
			rewardTier: "founding_chef_pro_3m",
			proGrantedAt: existing.proGrantedAt ?? nowIso,
			proExpiresAt: new Date(finalExpiryMs).toISOString(),
		};
		this.keys.set(normalized, updated);
		return updated;
	}

	setGraceUnlocked(unlocked: boolean): boolean {
		this.graceUnlocked = unlocked;
		return this.graceUnlocked;
	}

	isGraceUnlocked(): boolean {
		return this.graceUnlocked;
	}

	processPulse(
		input: AlphaPulseInput,
		nowIso = new Date().toISOString(),
	): AlphaPulseResult {
		const normalizedKey = input.key.trim().toUpperCase();
		const cleanDeviceId = input.deviceId.trim();

		if (!normalizedKey || !cleanDeviceId) {
			return { status: "revoked" };
		}

		if (normalizedKey === ALPHA_MASTER_KEY) {
			return {
				status: "active",
				...(this.graceUnlocked ? { graceUnlocked: true } : {}),
			};
		}

		const record = this.keys.get(normalizedKey);
		if (!record) {
			return { status: "revoked" };
		}

		if (record.status === "revoked") {
			return { status: "revoked" };
		}

		// Первая привязка ключа к устройству при первом пульсе/активации
		if (record.deviceId && record.deviceId !== cleanDeviceId) {
			return { status: "device_mismatch" };
		}

		const dessertsCount =
			typeof input.stats?.dessertsCount === "number" &&
			Number.isFinite(input.stats.dessertsCount)
				? Math.max(0, Math.floor(input.stats.dessertsCount))
				: record.dessertsCount;

		const ordersCount =
			typeof input.stats?.ordersCount === "number" &&
			Number.isFinite(input.stats.ordersCount)
				? Math.max(0, Math.floor(input.stats.ordersCount))
				: record.ordersCount;

		const updated: AlphaKeyRecord = {
			...record,
			status: record.status === "available" ? "assigned" : record.status,
			deviceId: record.deviceId ?? cleanDeviceId,
			dessertsCount,
			ordersCount,
			lastActiveAt: input.stats?.lastActiveAt ?? nowIso,
			lastPulseAt: nowIso,
		};
		this.keys.set(normalizedKey, updated);

		return {
			status: "active",
			...(updated.rewardTier ? { rewardTier: updated.rewardTier } : {}),
			...(updated.proExpiresAt ? { expiresAt: updated.proExpiresAt } : {}),
			...(this.graceUnlocked ? { graceUnlocked: true } : {}),
		};
	}

	getSummary(nowMs = Date.now()): AlphaPoolSummary {
		const records: AlphaKeyRecord[] = [];
		const staleKeys: string[] = [];
		let available = 0;
		let assigned = 0;
		let revoked = 0;
		let proGranted = 0;

		const staleCutoffMs = INACTIVE_THRESHOLD_DAYS * 24 * 60 * 60 * 1000;

		for (const key of ALPHA_CHEF_KEYS) {
			const record = this.keys.get(key);
			if (!record) continue;
			records.push(record);

			if (record.status === "available") available += 1;
			else if (record.status === "assigned") {
				assigned += 1;
				if (record.rewardTier) {
					proGranted += 1;
				}
				const referenceIso = record.lastPulseAt ?? record.assignedAt;
				if (referenceIso) {
					const refMs = Date.parse(referenceIso);
					if (Number.isFinite(refMs) && nowMs - refMs >= staleCutoffMs) {
						staleKeys.push(record.key);
					}
				}
			} else if (record.status === "revoked") {
				revoked += 1;
			}
		}

		let iosWaitlist = 0;
		for (const app of this.applications.values()) {
			if (app.decision === "waitlist_ios") {
				iosWaitlist += 1;
			}
		}

		return {
			total: ALPHA_CHEF_KEYS.length,
			available,
			assigned,
			revoked,
			proGranted,
			graceUnlocked: this.graceUnlocked,
			iosWaitlist,
			staleKeys,
			records,
		};
	}

	toSnapshot(): AlphaPoolSnapshot {
		const keys: Record<string, AlphaKeyRecord> = {};
		for (const [k, v] of this.keys.entries()) {
			keys[k] = v;
		}
		const applications: Record<string, AlphaApplicationRecord> = {};
		for (const [k, v] of this.applications.entries()) {
			applications[String(k)] = v;
		}
		return {
			keys,
			applications,
			...(this.graceUnlocked ? { graceUnlocked: true } : {}),
		};
	}
}

export class JsonFileAlphaPoolStore extends InMemoryAlphaPoolStore {
	private readonly filePath: string;

	constructor(filePath: string) {
		let snapshot: AlphaPoolSnapshot | undefined;
		if (existsSync(filePath)) {
			try {
				const raw = readFileSync(filePath, "utf-8");
				snapshot = JSON.parse(raw) as AlphaPoolSnapshot;
			} catch {
				snapshot = undefined;
			}
		}
		super(snapshot);
		this.filePath = filePath;
	}

	private persist(): void {
		writeFileSync(
			this.filePath,
			JSON.stringify(this.toSnapshot(), null, 2),
			"utf-8",
		);
	}

	override saveApplication(application: AlphaApplicationRecord): void {
		super.saveApplication(application);
		this.persist();
	}

	override assignNextAvailableKey(
		chatId: number,
		username: string,
		firstName: string,
		nowIso?: string,
	): AlphaKeyRecord | null {
		const result = super.assignNextAvailableKey(
			chatId,
			username,
			firstName,
			nowIso,
		);
		this.persist();
		return result;
	}

	override revokeKey(
		key: string,
		reason?: string,
		nowIso?: string,
	): AlphaKeyRecord | null {
		const result = super.revokeKey(key, reason, nowIso);
		this.persist();
		return result;
	}

	override grantProReward(
		key: string,
		days?: number,
		nowIso?: string,
	): AlphaKeyRecord | null {
		const result = super.grantProReward(key, days, nowIso);
		this.persist();
		return result;
	}

	override setGraceUnlocked(unlocked: boolean): boolean {
		const result = super.setGraceUnlocked(unlocked);
		this.persist();
		return result;
	}

	override processPulse(
		input: AlphaPulseInput,
		nowIso?: string,
	): AlphaPulseResult {
		const result = super.processPulse(input, nowIso);
		this.persist();
		return result;
	}
}
