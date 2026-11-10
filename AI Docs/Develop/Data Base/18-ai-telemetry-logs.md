# Table `ai_telemetry_logs` (AI Performance and Cost Telemetry)

> **Status:** ✅ Approved Table Specification  
> **Date:** October 2026  
> **DBMS:** Expo SQLite + Drizzle ORM (with 100% PostgreSQL compatibility)  
> **Section:** Develop / Data Base  
> **Related Features:**  
> * [F-008: AI On-Device Receipt OCR Scanner and Batch Price Entry](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-008-receipt-ocr-scanner.md)  
> * [F-010: Hands-Free Kitchen: Voice Assistant](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-010-voice-kitchen-assistant.md)  
> * [F-015: Hybrid Flavor Description Copy Generator](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-015-hybrid-flavor-copy-generator.md)  
> * [F-052: Noise-Resilient Fuzzy Ingredient Resolver](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Features/F-052-kitchen-noise-fuzzy-ingredient-resolver.md)  

---

## 1. Table Purpose
The `ai_telemetry_logs` table implements mandatory architectural requirements #9 and #13 from the database design standard:
1. Recording exact model and prompt versions (`model_version`).
2. Tracking input prompt tokens (`tokens_input`) and output tokens (`tokens_output`).
3. Monitoring financial costs (`cost_usd`).
4. Measuring inference execution latency in milliseconds (`processing_ms`).

It monitors the stability and latency of On-Device ML Kit OCR, the kitchen voice parser STT/TTS, and the hybrid selling flavor copy generator.

---

## 2. Table Structure (DDL)

| Field | SQLite Type | Drizzle Type | Nullable | Default | Description |
|:---|:---|:---|:---:|:---|:---|
| `id` | `TEXT` | `text().primaryKey()` | NO | `crypto.randomUUID()` | Primary Key UUID v4 (RFC 4122) |
| `user_id` | `TEXT` | `text().references(() => users.id)` | NO | - | Session owner (FK `users.id`) |
| `feature_id` | `TEXT` | `text()` | NO | - | Feature identifier (`F-008-ocr`, `F-010-voice`, `F-015-flavor`) |
| `operation_name` | `TEXT` | `text()` | NO | - | Operation name (`extract_receipt_text`, `parse_voice_command`) |
| `model_version` | `TEXT` | `text()` | NO | - | Model and prompt version (`mlkit-text-v1_prompt-v2`, `whisper-tiny-ru`) |
| `tokens_input` | `INTEGER` | `integer()` | NO | `0` | Inbound token or character count |
| `tokens_output` | `INTEGER` | `integer()` | NO | `0` | Outbound generated token count |
| `cost_usd` | `REAL` | `real()` | NO | `0.0` | Monetary cost of operation in USD ($0.0 for On-Device) |
| `processing_ms` | `INTEGER` | `integer()` | NO | - | Model inference and processing latency (ms) |
| `status` | `TEXT` | `text()` | NO | `'done'` | Execution outcome: `pending`, `processing`, `done`, `failed` |
| `error_message` | `TEXT` | `text()` | YES | `NULL` | Failure details (background noise, low OCR confidence) |
| `created_at` | `TEXT` | `text()` | NO | `(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))` | Execution timestamp (ISO-8601 UTC) |

---

## 3. Drizzle ORM Schema (TypeScript)

```typescript
import { sqliteTable, text, real, integer, index } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
import { users } from './01-users';

export const aiTelemetryLogs = sqliteTable(
  'ai_telemetry_logs',
  {
    id: text('id')
      .primaryKey()
      .$defaultFn(() => crypto.randomUUID()),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    featureId: text('feature_id').notNull(),
    operationName: text('operation_name').notNull(),
    modelVersion: text('model_version').notNull(),
    tokensInput: integer('tokens_input').notNull().default(0),
    tokensOutput: integer('tokens_output').notNull().default(0),
    costUsd: real('cost_usd').notNull().default(0.0),
    processingMs: integer('processing_ms').notNull(),
    status: text('status', { enum: ['pending', 'processing', 'done', 'failed'] })
      .notNull()
      .default('done'),
    errorMessage: text('error_message'),
    createdAt: text('created_at').notNull().default(sql`(strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`),
  },
  (table) => ({
    featureDateIdx: index('idx_ai_telemetry_feature_date').on(table.featureId, table.createdAt),
    userIdIdx: index('idx_ai_telemetry_user_id').on(table.userId),
  })
);
```

---

## 4. Indexes
* `idx_ai_telemetry_feature_date` — composite index on `(feature_id, created_at DESC)` for identifying latency regressions following library or model updates.
* `idx_ai_telemetry_user_id` — index on `user_id` for aggregate cost monitoring.

---

## 5. Foreign Keys
* `user_id` → `users.id` (`ON DELETE CASCADE`)

---

## 6. Notes and Architectural Decisions
* **On-Device Cost-Efficiency Verification:** Because the application operates 100% serverlessly ($0/month backend overhead), `cost_usd` for native Google ML Kit and Apple Vision modules is always `0.0`. Tracking `processing_ms` ensures that older Android hardware does not exceed the 2-second user experience budget when scanning lengthy retail receipts.
* **Prompt Version Auditing:** If a cloud LLM is connected for creative flavor generation in future phases (e.g. Claude 3.5 Haiku or GPT-4o-mini), `model_version` strictly captures the paired model ID and prompt template version, e.g. `"gpt-4o-mini-2024-07-18_flavor-prompt-v2"`.

---

## 7. FIFO Table Rotation Trigger (500 Records Cap)

To safeguard mobile device storage from unbounded log accumulation and satisfy NFR Maintainability & Performance limits, an automated FIFO rotation trigger is enforced at the SQLite level. No more than 500 recent telemetry log entries are retained per user:

```sql
CREATE TRIGGER IF NOT EXISTS trg_ai_telemetry_logs_fifo_cleanup
AFTER INSERT ON ai_telemetry_logs
BEGIN
  DELETE FROM ai_telemetry_logs
  WHERE id IN (
    SELECT id FROM ai_telemetry_logs
    WHERE user_id = NEW.user_id
    ORDER BY created_at DESC
    LIMIT -1 OFFSET 500
  );
END;
```
