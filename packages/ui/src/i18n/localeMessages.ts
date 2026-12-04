import { ZCODE_PRODUCT_NAME, type Locale } from "@zcode/shared";
import zhCN from "./locales/zh-CN.js";
import enUS from "./locales/en-US.js";
import jaJP from "./locales/ja-JP.js";
import ruRU from "./locales/ru-RU.js";
import koKR from "./locales/ko-KR.js";

/**
 * 语言 → 翻译消息映射。IntlProvider 与 ErrorBoundary 共用这一份。
 * 日/俄/韩文案表可能缺 key（例如官方版本安全校验文案只有中英），缺失时先回退 en-US，
 * 避免界面直接露出 key；中文表是完整的，不需要合并。
 */
const localizedMessages: Record<Locale, Record<string, string>> = {
  "zh-CN": zhCN,
  "en-US": enUS,
  "ja-JP": { ...enUS, ...jaJP },
  "ru-RU": { ...enUS, ...ruRU },
  "ko-KR": { ...enUS, ...koKR },
};


// mae: 只映射当前应用的产品名文案，上游服务与产品能力名称由各自消息提供。
const productNameMessages = [
  "welcome.title",
  "login.title",
  "login.description",
  "startup.global.silent",
  "startup.global.starting_services",
  "titleBar.menu.help.about",
  "tray.tooltip",
  "tray.menu.openZCode",
  "resourceManager.appUsage",
  "settingsSync.action.finish",
  "onboarding.dialog.title",
  "onboarding.welcome.title",
  "onboarding.welcome.start",
];

function withProductName(messages: Record<string, string>) {
  if (ZCODE_PRODUCT_NAME === "ZCode") return messages;
  const branded = { ...messages };
  for (const key of productNameMessages) {
    const message = messages[key];
    if (message) branded[key] = message.replaceAll("ZCode", ZCODE_PRODUCT_NAME);
  }
  return branded;
}

export const LOCALE_MESSAGES = {
  "zh-CN": withProductName(localizedMessages["zh-CN"]),
  "en-US": withProductName(localizedMessages["en-US"]),
  "ja-JP": withProductName(localizedMessages["ja-JP"]),
  "ru-RU": withProductName(localizedMessages["ru-RU"]),
  "ko-KR": withProductName(localizedMessages["ko-KR"]),
};
