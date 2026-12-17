---
name: keystore-backup
description: >-
  Резервное копирование Android Keystore (локального *.keystore/*.jks или облачного Expo EAS) для BakeCost Pro (`com.bakecostpro.app`),
  чтобы все будущие обновления 1.0+ сохраняли локальную SQLite-базу пользователей без переустановки. Вызывается командой /keystore-backup или /backup-keystore.
---

# Команда `/keystore-backup` — Резервная копия Android Keystore (BakeCost Pro)

Скрипт: [`backup-android-keystore.ps1`](file:///F:/%D0%98%D0%B4%D0%B5%D0%B8%20%D0%B8%20MVP/V1%20MVP/app/scripts/backup-android-keystore.ps1)  
Команда CLI в `V1 MVP/app`: `npm run keystore:backup`  
Slash-команда чата: `/keystore-backup`

## Инструкция
1. Выполнить `npm run keystore:backup` в `F:\Идеи и MVP\V1 MVP\app`.
2. Если используются облачные сборки Expo EAS (локальный `.jks` не найден), скачать текущий Keystore через `npx --yes eas-cli credentials -p android` в `%USERPROFILE%\BakeCostPro-Keystore-Backup\`.
3. Убедиться через `git status`, что `.keystore` / `.jks` / `.p12` не отслеживаются Git.
