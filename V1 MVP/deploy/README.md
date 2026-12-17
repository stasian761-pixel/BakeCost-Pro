# Развёртывание лендинга, бота и `/api/beta/pulse` на новом VPS

> **Цель:** Поднять единый стабильный HTTPS-домен для:
> - закрытого лендинга (`https://ваш-домен/`),
> - инструкции Mini App (`https://ваш-домен/mini-app/`),
> - живого счётчика мест (`GET /api/alpha/slots`),
> - пульса ключей приложения (`POST /api/beta/pulse`),
> - Telegram-бота отбора `@Bake_inform_bot`.

---

## 1. Подготовка сервера и обход ТСПУ для Telegram API

> [!IMPORTANT]
> Поскольку с 2025–2026 гг. на российских VPS прямой доступ к `api.telegram.org` режется через ТСПУ, используется **гибридная стерильная схема (прод: `bakecost.ru` на `94.159.102.56`)**:
> - основной сайт `bakecost.ru` и `www.bakecost.ru` обслуживаются **напрямую с российского VPS (`94.159.102.56`)** через Cloudflare DNS в режиме **`DNS only` (серая тучка)** — чтобы кондитеры в РФ и Android APK (`POST /api/beta/pulse`) не зависели от блокировок CDN;
> - статика лендинга (`pixel-perfect-screenshot-main/.output/public/`) отдаётся напрямую **Caddy** из `/var/www/bakecost/`;
> - для запросов самого Node-бота к Telegram API используется бесплатный **Cloudflare Worker** на поддомене **`tg.bakecost.ru`** (`TELEGRAM_API_BASE_URL=https://tg.bakecost.ru/tg-bc9x7k`, т.к. `*.workers.dev` также режется ТСПУ).

1. **Направьте домен на VPS:** в панели регистратора создайте `A`-запись `@` (и `www`) на IP нового сервера.
2. **Установите Node.js 22 LTS и Caddy (авто-HTTPS):**
   ```bash
   sudo apt update && sudo apt install -y curl debian-keyring debian-archive-keyring apt-transport-https caddy
   curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
   sudo apt install -y nodejs
   ```

---

## 2. Загрузка проекта и настройка `.env`

1. Скопируйте каталоги `telegram-bot/` и `landing/` (или статическую сборку Lovable-макета из [`F:\Идеи и MVP\Лэндос\pixel-perfect-screenshot-main`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/Лэндос/pixel-perfect-screenshot-main) согласно [дизайн-спецификации лендинга](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/Design/alpha-landing-design.md)) в `/opt/bakecost/` (или склонируйте ветку репозитория).
2. Установите зависимости бота:
   ```bash
   cd /opt/bakecost/telegram-bot
   npm install
   cp .env.example .env
   nano .env
   ```
3. Заполните `.env`:
   ```env
   TELEGRAM_BOT_TOKEN=ваш_токен_от_BotFather
   MINI_APP_URL=https://ваш-домен/mini-app/
   ADMIN_CHAT_ID=ваш_личный_chat_id
   SUPPORT_GROUP_ID=id_группы_поддержки
   MINI_APP_PORT=4173
   APK_DOWNLOAD_URL=https://ваш-домен/downloads/bakecost-pro.apk
   FOUNDING_CHEFS_CHAT_URL=https://t.me/+приглашение_в_закрытый_чат
   ```
   *(Важно: когда `MINI_APP_URL` начинается с `https://`, бот не запускает временный туннель `cloudflared` — вся раздача идёт стабильно через ваш домен!)*

---

## 3. Раздача видео `demo.mp4` и APK (опционально)

Если хотите выложить 15-секундное видео на лендинг и сам APK на свой домен:
```bash
sudo mkdir -p /var/www/bakecost/downloads
# Положите сюда demo.mp4 и bakecost-pro.apk
```
Пока файла `/var/www/bakecost/demo.mp4` нет, лендинг автоматически показывает встроенную пошаговую визуализацию работы приложения.

---

## 4. Запуск 24/7 через `systemd` + `Caddy`

```bash
# 1. Настройте домен в Caddyfile
sudo sed 's/your-domain.ru/ваш-домен/g' /opt/bakecost/deploy/Caddyfile | sudo tee /etc/caddy/Caddyfile
sudo systemctl restart caddy

# 2. Запустите бота как системную службу
sudo cp /opt/bakecost/deploy/bakecost-bot.service /etc/systemd/system/bakecost-bot.service
sudo systemctl daemon-reload
sudo systemctl enable --now bakecost-bot
sudo systemctl status bakecost-bot
```

Проверка работы:
```bash
curl -s https://ваш-домен/health
curl -s https://ваш-домен/api/alpha/slots
```

---

## 5. Пересборка APK перед запуском рекламы

Перед сборкой финального альфа-APK задайте переменную окружения сборки в `app/`:
```env
EXPO_PUBLIC_BETA_ACCESS_URL=https://ваш-домен/api/beta/pulse
```
После этого все активированные ключи `CHEF-2026-01` .. `CHEF-2026-15` будут автоматически привязываться к первому устройству и управляться из вашей группы в Telegram.

---

## 6. Бесшовный переход базы пользователей в PRO (и сохранение Keystore)

1. **Один и тот же Android Keystore + `com.bakecostpro.app`:** финальный альфа-APK и все будущие релизы 1.0+ обязаны подписываться **тем же самым Android Keystore** (для быстрой выгрузки используйте команду `/keystore-backup` в чате или `npm run keystore:backup` в `V1 MVP/app`). Тогда обновление ставится поверх без удаления данных, и вся SQLite-база (`bakecost.db`: клиенты, заказы, рецепты, сырьё и ключ шефа в `usage_events`) полностью сохраняется.
2. **Управляемое продление (+90 дней PRO) через `/api/beta/pulse`:** после выполнения условий теста (3 заказа + отзыв) нажмите **`🎁 +3м PRO CHEF-2026-XX`** в `/pool` (или отправьте `/grant_pro CHEF-2026-XX`). При следующем открытии с интернетом приложение само продлит доступ на 3 месяца PRO и закрепит статус `founding_chef_pro_3m`.
3. **Мягкий режим «как есть» (`/unlock_pool`):** если релиз задерживается или тест решили поставить на паузу без блокировки пользователей, включите `/unlock_pool` (или кнопку в `/pool`) — у всех активных ключей снимается таймер окончания (отозванные `revoked` остаются заблокированы).
4. **Страховка перед релизом 1.0:** перед выходом публичной версии 1.0 перенести схему БД строго через Drizzle-миграции и предусмотреть резервный экспорт/импорт базы ([`cloud-backup-design.md`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/AI%20Docs/Design/cloud-backup-design.md)).
