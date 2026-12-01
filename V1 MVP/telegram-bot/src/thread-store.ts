import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { ThreadMappingSnapshot } from "./bot-types.js";

export interface ThreadMappingStore {
	getUserPrivateTopic(userChatId: number): number | undefined;
	setUserPrivateTopic(userChatId: number, threadId: number): void;
	clearUserPrivateTopic(userChatId: number): void;
	getAdminTicketTopic(userChatId: number): number | undefined;
	setAdminTicketTopic(userChatId: number, adminThreadId: number): void;
	getUserChatByAdminTopic(adminThreadId: number): number | undefined;
}

export class InMemoryThreadStore implements ThreadMappingStore {
	private readonly userPrivateTopics = new Map<number, number>();
	private readonly adminTicketTopics = new Map<number, number>();
	private readonly adminTopicToUserChat = new Map<number, number>();

	constructor(initial?: ThreadMappingSnapshot) {
		if (initial) {
			for (const [k, v] of Object.entries(initial.userPrivateTopics)) {
				this.userPrivateTopics.set(Number(k), v);
			}
			for (const [k, v] of Object.entries(initial.adminTicketTopics)) {
				this.adminTicketTopics.set(Number(k), v);
			}
			for (const [k, v] of Object.entries(initial.adminTopicToUserChat)) {
				this.adminTopicToUserChat.set(Number(k), v);
			}
		}
	}

	getUserPrivateTopic(userChatId: number): number | undefined {
		return this.userPrivateTopics.get(userChatId);
	}

	setUserPrivateTopic(userChatId: number, threadId: number): void {
		this.userPrivateTopics.set(userChatId, threadId);
	}

	clearUserPrivateTopic(userChatId: number): void {
		this.userPrivateTopics.delete(userChatId);
	}

	getAdminTicketTopic(userChatId: number): number | undefined {
		return this.adminTicketTopics.get(userChatId);
	}

	setAdminTicketTopic(userChatId: number, adminThreadId: number): void {
		this.adminTicketTopics.set(userChatId, adminThreadId);
		this.adminTopicToUserChat.set(adminThreadId, userChatId);
	}

	getUserChatByAdminTopic(adminThreadId: number): number | undefined {
		return this.adminTopicToUserChat.get(adminThreadId);
	}

	toSnapshot(): ThreadMappingSnapshot {
		const userPrivateTopics: Record<string, number> = {};
		for (const [k, v] of this.userPrivateTopics.entries()) {
			userPrivateTopics[String(k)] = v;
		}

		const adminTicketTopics: Record<string, number> = {};
		for (const [k, v] of this.adminTicketTopics.entries()) {
			adminTicketTopics[String(k)] = v;
		}

		const adminTopicToUserChat: Record<string, number> = {};
		for (const [k, v] of this.adminTopicToUserChat.entries()) {
			adminTopicToUserChat[String(k)] = v;
		}

		return {
			userPrivateTopics,
			adminTicketTopics,
			adminTopicToUserChat,
		};
	}
}

export class JsonFileThreadStore extends InMemoryThreadStore {
	private readonly filePath: string;

	constructor(filePath: string) {
		let snapshot: ThreadMappingSnapshot | undefined;
		if (existsSync(filePath)) {
			try {
				const raw = readFileSync(filePath, "utf-8");
				snapshot = JSON.parse(raw) as ThreadMappingSnapshot;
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

	override setUserPrivateTopic(userChatId: number, threadId: number): void {
		super.setUserPrivateTopic(userChatId, threadId);
		this.persist();
	}

	override clearUserPrivateTopic(userChatId: number): void {
		super.clearUserPrivateTopic(userChatId);
		this.persist();
	}

	override setAdminTicketTopic(
		userChatId: number,
		adminThreadId: number,
	): void {
		super.setAdminTicketTopic(userChatId, adminThreadId);
		this.persist();
	}
}
