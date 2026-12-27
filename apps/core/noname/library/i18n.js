const catalogs = {
	zh: Object.create(null),
	en: Object.create(null),
};

let language = "zh";

export const languages = {
	zh: "中文",
	en: "English",
};

/**
 * @returns {"zh" | "en"}
 */
export function getLanguage() {
	return language;
}

/**
 * @param {string} [next]
 * @returns {"zh" | "en"}
 */
export function setLanguage(next) {
	language = next === "en" ? "en" : "zh";
	return language;
}

/**
 * @param {string} lang
 * @param {Record<string, string>} map
 */
export function registerLocale(lang, map) {
	if (!map || typeof map !== "object") {
		return;
	}
	if (!catalogs[lang]) {
		catalogs[lang] = Object.create(null);
	}
	Object.assign(catalogs[lang], map);
}

/**
 * Return the active-language string for a translation key.
 * Missing English entries fall back to the Chinese source text.
 *
 * @param {string} key
 * @param {string} [fallback]
 * @returns {string}
 */
export function resolveTranslation(key, fallback) {
	if (language !== "zh") {
		const value = catalogs[language]?.[key];
		if (typeof value === "string" && value.length) {
			return value;
		}
	}
	return fallback;
}

/**
 * Look up a UI chrome string. Keys are stored as `ui_<name>`.
 *
 * @param {string} key
 * @param {string} fallback
 * @returns {string}
 */
export function uiText(key, fallback) {
	return resolveTranslation("ui_" + key, fallback);
}

export function applyDocumentLanguage() {
	if (typeof document === "undefined") {
		return;
	}
	document.documentElement.lang = language === "en" ? "en" : "zh-CN";
	document.title = language === "en" ? "Noname" : "无名杀";
}

/**
 * Load overlay catalogs for the selected language.
 * Chinese remains the source language already stored in `lib.translate`.
 *
 * @param {string} [nextLanguage]
 * @returns {Promise<"zh" | "en">}
 */
export async function loadLocale(nextLanguage) {
	const lang = setLanguage(nextLanguage || "zh");
	if (lang === "en") {
		const modules = await Promise.all([
			import("../../locale/en/core.js"),
			import("../../locale/en/package.js"),
			import("../../locale/en/ui.js"),
			import("../../locale/en/standard.js"),
			import("../../locale/en/identity.js"),
		]);
		for (const mod of modules) {
			registerLocale("en", mod.default || mod);
		}
	}
	applyDocumentLanguage();
	return lang;
}
