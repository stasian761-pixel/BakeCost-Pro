# Реестр навыков проекта («AI Docs»)

В каталоге `AI Docs/Skills` каждый навык полностью изолирован и расположен в собственной отдельной папке:

1. 🎨 **Дизайн-система Serene UI («Frosted Kitchen Ledger»):**
   - Расположение: [`design-system/SKILL.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/design-system/SKILL.md)
   - Команда вызова: `/ai-docs-design`
   - Назначение: Регламент верстки всех 21 экранов, токены OKLCH, типографика Sora/Manrope, кухонная эргономика $\ge 48-56$ dp.

2. 📚 **Актуализация документации (Doc Updater):**
   - Расположение: [`doc-updater/SKILL.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/doc-updater/SKILL.md)
   - Спецификации разделов: [`doc-updater/references/directory-specs.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/doc-updater/references/directory-specs.md)
   - Шаблоны документов: [`doc-updater/references/templates.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/doc-updater/references/templates.md)
   - Команда вызова: `/ai-docs-sync` или `/doc-updater`
   - Назначение: Проверка и пошаговая синхронизация всех 14 разделов документации после изменений в кодовой базе.

3. 🧭 **Разработка с ориентацией на документацию (Dev Doc Guide):**
   - Расположение: [`dev-doc-guide/SKILL.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/dev-doc-guide/SKILL.md)
   - Команда вызова: `/ai-docs-guide` или `/dev-guide`
   - Назначение: Последовательный аудит документации перед началом разработки: нефункциональные требования (NFR), архитектура, сервисы API, схемы 21 экрана и реестр 100 фичей.

4. 💾 **Работа с локальной базой данных SQLite (Expo SQLite):**
   - Расположение: [`expo-sqlite/SKILL.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/expo-sqlite/SKILL.md)
   - Справочник конфигурации и Web: [`expo-sqlite/references/web-and-config.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/expo-sqlite/references/web-and-config.md)
   - Назначение: Персистентное хранение и запросы к локальной БД в Expo/React Native (CRUD, транзакции, миграции схем, параметризованные запросы, `SQLiteProvider`, `kv-store`).

5. 🧪 **Написание тестов и контроль качества (Test Writer & QA):**
   - Расположение: [`test-writer/SKILL.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/test-writer/SKILL.md)
   - Настройка Vitest и нативные моки: [`test-writer/references/vitest-setup-and-mocks.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/test-writer/references/vitest-setup-and-mocks.md)
   - Тесты кондитерских формул: [`test-writer/references/confectionery-calculators-tests.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/test-writer/references/confectionery-calculators-tests.md)
   - Мобильные E2E сценарии: [`test-writer/references/maestro-e2e-patterns.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/test-writer/references/maestro-e2e-patterns.md)
   - Команда вызова: `/test-writer`, `/write-tests`, `/run-tests`, `/test-guide`
   - Назначение: Принцип «Ни строчки кода без тестов» (Zero Untested Code). Обязательное создание и обновление модульных тестов (Vitest 100% покрытие калькуляторов), стейта Zustand, целостности SQLite/Drizzle, эргономики RNTL и мобильных E2E тестов Maestro при любом добавлении или изменении функционала.

6. 🔐 **Мульти-аутентификация и безопасность (Auth Providers & Security):**
   - Расположение: [`auth-providers/SKILL.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/auth-providers/SKILL.md)
   - Провайдеры и OAuth2/PKCE: [`auth-providers/references/providers-and-oauth.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/auth-providers/references/providers-and-oauth.md)
   - Каталог ошибок и устранение сбоев: [`auth-providers/references/auth-errors-and-troubleshooting.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/auth-providers/references/auth-errors-and-troubleshooting.md)
   - Пароли, Email OTP и Zero-Auth: [`auth-providers/references/passwords-otp-and-guest.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/auth-providers/references/passwords-otp-and-guest.md)
   - Безопасность Keychain и сессии: [`auth-providers/references/best-practices-and-secure-storage.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/auth-providers/references/best-practices-and-secure-storage.md)
   - Команда вызова: `/auth-guide`, `/auth-providers`
   - Назначение: Комплексный регламент аутентификации в Expo / React Native (`expo-auth-session`, `expo-apple-authentication`, `@react-native-google-signin`, VK ID, Яндекс ID, Email OTP, политики паролей), нормализация кодов ошибок, изолированное хранилище токенов `expo-secure-store`, мгновенный гостевой старт (Zero-Auth) и бесконфликтное связывание аккаунтов без потери рецептов.

7. 💻 **Вызов субагента-кодера (Coder Subagent Runner):**
   - Расположение: [`coder/SKILL.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/coder/SKILL.md)
   - Спецификация субагента: [`../Subagents/coder.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Subagents/coder.md)
   - Команда вызова: `/coder`, `/code`
   - Назначение: Запуск автономного субагента «Кодер» (Senior Coder / Developer) для реализации кода, UI-компонентов, интеграции SQLite/Drizzle и написания 100% тестов.

8. 🌐 **Актуальная документация библиотек и API (Context7):**
   - Расположение: [`context7/SKILL.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/context7/SKILL.md)
   - Справочник MCP: [`context7/references/mcp-guide.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/context7/references/mcp-guide.md)
   - Справочник CLI: [`context7/references/cli-reference.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/context7/references/cli-reference.md)
   - Лучшие практики: [`context7/references/best-practices.md`](file:///F:/Идеи%20и%20MVP/AI%20Docs/Skills/context7/references/best-practices.md)
   - Команда вызова: `/context7`, `/docs`, `/find-docs` (срабатывает **автоматически** при любых вопросах по библиотекам, API, настройкам, миграциям и кодогенерации)
   - Назначение: Защита от галлюцинаций устаревших API в кодовой базе. Извлечение живой документации и рабочих примеров кода для Expo, React Native, SQLite, Drizzle ORM, Zustand, Vitest, NativeWind и любых других библиотек через Context7 MCP (`resolve-library-id`, `query-docs`) или CLI (`ctx7`).




