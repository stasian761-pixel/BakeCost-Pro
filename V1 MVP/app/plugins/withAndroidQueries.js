const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * Expo Config Plugin для регистрации банковских схем и пакетов в AndroidManifest.xml (<queries>).
 * Необходим для Android 11+ (API 30+), чтобы нативное приложение могло определять
 * и напрямую запускать установленные мобильные банковские приложения СБП (Альфа, Сбер, Т-Банк и др.).
 */
const withAndroidQueries = (config) => {
  return withAndroidManifest(config, (manifestConfig) => {
    const androidManifest = manifestConfig.modResults.manifest;

    if (!androidManifest.queries || !androidManifest.queries.length) {
      androidManifest.queries = [{}];
    }
    const queries = androidManifest.queries[0];
    if (!queries.package) {
      queries.package = [];
    }
    if (!queries.intent) {
      queries.intent = [];
    }

    const bankPackages = [
      'ru.alfabank.oal',
      'ru.alfabank.mobile.android',
      'ru.sberbankmobile',
      'ru.sberbank.sbol',
      'com.idamob.tinkoff.android',
      'ru.tbank.mobile',
      'ru.raiffeisennews',
      'ru.vtb24.mobilebanking.android',
      'ru.vtb.mobile',
      'ru.nspk.sbpay',
      'com.whatsapp',
      'org.telegram.messenger',
    ];

    const bankSchemes = [
      'alfabank',
      'bank100000000008',
      'sberbankonline',
      'sberbank',
      'sbol',
      'bank100000000111',
      'tbank',
      'tinkoffbank',
      'bank100000000004',
      'rconnect',
      'raiffeisen',
      'bank100000000007',
      'vtb',
      'vtb24',
      'vtb-online',
      'vtb-dbo',
      'bank110000000005',
      'bank100000000005',
      'sbpay',
      'bank100000000000',
      'whatsapp',
      'tg',
      'tel',
    ];

    // Добавляем пакеты в queries
    bankPackages.forEach((pkg) => {
      queries.package.push({
        $: { 'android:name': pkg },
      });
    });

    // Добавляем схемы URL intents в queries
    bankSchemes.forEach((scheme) => {
      queries.intent.push({
        action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
        data: [{ $: { 'android:scheme': scheme } }],
      });
      // Для схем СБП также явно регистрируем с хостом qr.nspk.ru
      if (scheme.startsWith('bank')) {
        queries.intent.push({
          action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
          data: [{ $: { 'android:scheme': scheme, 'android:host': 'qr.nspk.ru' } }],
        });
      }
    });

    return manifestConfig;
  });
};

module.exports = withAndroidQueries;
