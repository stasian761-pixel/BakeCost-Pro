const { withAndroidManifest } = require('@expo/config-plugins');

/**
 * Expo Config Plugin для регистрации банковских схем и пакетов в AndroidManifest.xml (<queries>).
 * Необходим для Android 11+ (API 30+), чтобы нативное приложение могло определять
 * и напрямую запускать установленные мобильные банковские приложения СБП (Альфа, Сбер, Т-Банк и др.).
 */
const withAndroidQueries = (config) => {
  return withAndroidManifest(config, (manifestConfig) => {
    const androidManifest = manifestConfig.modResults.manifest;

    if (!androidManifest.queries) {
      androidManifest.queries = [];
    }

    const bankPackages = [
      'ru.alfabank.mobile.android',
      'ru.sberbankmobile',
      'com.idamob.tinkoff.android',
      'ru.raiffeisennews',
      'ru.vtb24.mobilebanking.android',
      'ru.nspk.sbpay',
      'com.whatsapp',
      'org.telegram.messenger',
    ];

    const bankSchemes = [
      'alfabank',
      'sberbankonline',
      'sberbank',
      'sbol',
      'tbank',
      'tinkoffbank',
      'rconnect',
      'raiffeisen',
      'vtb',
      'vtb24',
      'sbpay',
      'whatsapp',
      'tg',
      'tel',
    ];

    // Добавляем пакеты в queries
    bankPackages.forEach((pkg) => {
      androidManifest.queries.push({
        package: [{ $: { 'android:name': pkg } }],
      });
    });

    // Добавляем схемы URL intents в queries
    bankSchemes.forEach((scheme) => {
      androidManifest.queries.push({
        intent: [
          {
            action: [{ $: { 'android:name': 'android.intent.action.VIEW' } }],
            data: [{ $: { 'android:scheme': scheme } }],
          },
        ],
      });
    });

    return manifestConfig;
  });
};

module.exports = withAndroidQueries;
