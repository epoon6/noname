const catalogs = {
	zh: Object.create(null),
	en: Object.create(null),
};

const sourceIndex = {
	zh: Object.create(null),
};

let phraseIndex = {
	zh: [],
	en: [],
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

function rebuildPhraseIndex(lang) {
	const table = catalogs[lang] || {};
	const source = catalogs.zh || {};
	const phrases = [];
	for (const key of Object.keys(source)) {
		const zh = source[key];
		if (typeof zh === "string" && zh.length >= 2 && /[\u4e00-\u9fff]/.test(zh)) {
			phrases.push(zh);
		}
	}
	if (lang !== "zh") {
		for (const key of Object.keys(table)) {
			const value = table[key];
			if (typeof value === "string" && value.length >= 2 && /[\u4e00-\u9fff]/.test(key)) {
				phrases.push(key);
			}
		}
	}
	phraseIndex[lang] = [...new Set(phrases)].sort((a, b) => b.length - a.length);
}

function rebuildSourceIndex() {
	sourceIndex.zh = Object.create(null);
	const source = catalogs.zh || {};
	for (const [key, value] of Object.entries(source)) {
		if (typeof value !== "string" || !value) {
			continue;
		}
		if (!sourceIndex.zh[value]) {
			sourceIndex.zh[value] = key;
		}
	}
	rebuildPhraseIndex("zh");
	rebuildPhraseIndex("en");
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
	rebuildSourceIndex();
}

/**
 * Register Chinese-source UI phrases for a language.
 * Kept so older phrase maps still load; values are stored as catalog entries.
 *
 * @param {string} lang
 * @param {Record<string, string>} map
 */
export function registerPhrases(lang, map) {
	if (!map || typeof map !== "object") {
		return;
	}
	if (!catalogs[lang]) {
		catalogs[lang] = Object.create(null);
	}
	for (const [source, translated] of Object.entries(map)) {
		if (typeof source !== "string" || typeof translated !== "string") {
			continue;
		}
		const key = sourceIndex.zh[source] || "txt_" + hashText(source);
		if (!catalogs.zh[key]) {
			catalogs.zh[key] = source;
		}
		catalogs[lang][key] = translated;
	}
	rebuildSourceIndex();
}

function hashText(text) {
	let hash = 2166136261;
	for (let i = 0; i < text.length; i++) {
		hash ^= text.charCodeAt(i);
		hash = Math.imul(hash, 16777619);
	}
	return (hash >>> 0).toString(16);
}

function catalogValue(lang, key) {
	if (!catalogs[lang] || !(key in catalogs[lang])) {
		return null;
	}
	const value = catalogs[lang][key];
	return typeof value === "string" ? value : null;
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
		const value = catalogValue(language, key);
		if (value !== null) {
			return value;
		}
	}
	const source = catalogValue("zh", key);
	if (source !== null) {
		return source;
	}
	return fallback;
}

/**
 * Look up a dictionary key in the active language.
 *
 * @param {string} key
 * @param {string} [fallback]
 * @returns {string}
 */
export function t(key, fallback) {
	return resolveTranslation(key, fallback);
}

/**
 * Look up a dictionary template and fill `{name}` placeholders.
 *
 * @param {string} key
 * @param {string} fallback
 * @param {Record<string, unknown>} [vars]
 * @returns {string}
 */
export function tf(key, fallback, vars = {}) {
	let text = resolveTranslation(key, fallback);
	if (typeof text !== "string") {
		text = fallback;
	}
	for (const [name, value] of Object.entries(vars)) {
		text = text.split("{" + name + "}").join(value == null ? "" : String(value));
	}
	return text;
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

/**
 * Translate a hardcoded Chinese UI string through the dictionary.
 * Exact matches win. Longer phrases are also replaced inside mixed text.
 *
 * @param {unknown} text
 * @returns {unknown}
 */
export function translateText(text) {
	if (typeof text !== "string" || !text) {
		return text;
	}
	if (language === "zh") {
		return text;
	}
	const exactKey = sourceIndex.zh[text];
	if (exactKey) {
		const translated = catalogValue(language, exactKey);
		if (translated !== null) {
			return translated;
		}
	}
	const keyed = catalogValue(language, text);
	if (keyed !== null) {
		return keyed;
	}
	if (!/[\u4e00-\u9fff]/.test(text)) {
		return text;
	}
	let result = text;
	for (const phrase of phraseIndex.zh || []) {
		if (phrase.length < 3 || !result.includes(phrase)) {
			continue;
		}
		const key = sourceIndex.zh[phrase];
		const translated = key ? catalogValue(language, key) : null;
		if (translated !== null) {
			result = result.split(phrase).join(translated);
		}
	}
	return result;
}

/**
 * @param {unknown} text
 * @returns {unknown}
 */
export function translatePhrase(text) {
	return translateText(text);
}

/**
 * @param {HTMLElement | null | undefined} node
 * @param {string} source
 * @returns {boolean}
 */
export function textEquals(node, source) {
	if (!node) {
		return false;
	}
	if (node._i18nSource === source || node.innerHTML === source) {
		return true;
	}
	return node.innerHTML === translateText(source);
}

/**
 * @param {HTMLElement} node
 * @param {string} source
 * @returns {HTMLElement}
 */
export function setDisplayText(node, source) {
	if (!node) {
		return node;
	}
	node._i18nSource = source;
	node.innerHTML = translateText(source);
	return node;
}

function configKey(prefix, path) {
	return [prefix, ...path].join("_");
}

function bindConfigNode(obj, prefix, path) {
	if (!obj || typeof obj !== "object") {
		return;
	}
	const i18n = {};
	if (typeof obj.name === "string" && obj.name) {
		const key = configKey(prefix, [...path, "name"]);
		i18n.name = key;
		if (!catalogs.zh[key]) {
			catalogs.zh[key] = obj.name;
		}
	}
	if (typeof obj.intro === "string" && obj.intro) {
		const key = configKey(prefix, [...path, "intro"]);
		i18n.intro = key;
		if (!catalogs.zh[key]) {
			catalogs.zh[key] = obj.intro;
		}
	}
	let items = null;
	try {
		items = obj.item;
	} catch (e) {
		items = null;
	}
	if (items && typeof items === "object" && !Array.isArray(items)) {
		i18n.item = {};
		for (const [value, label] of Object.entries(items)) {
			if (typeof label !== "string" || !label) {
				continue;
			}
			const key = configKey(prefix, [...path, "item", value]);
			i18n.item[value] = key;
			if (!catalogs.zh[key]) {
				catalogs.zh[key] = label;
			}
		}
	}
	if (i18n.name || i18n.intro || i18n.item) {
		obj._i18n = i18n;
	}
	for (const [child, value] of Object.entries(obj)) {
		if (!value || typeof value !== "object" || Array.isArray(value) || child === "item" || child.startsWith("_")) {
			continue;
		}
		bindConfigNode(value, prefix, [...path, child]);
	}
}

/**
 * Attach dictionary keys to settings objects and register their Chinese source.
 *
 * @param {object} lib
 */
export function bindGameDictionaries(lib) {
	if (!lib) {
		return;
	}
	if (lib.configMenu) {
		bindConfigNode(lib.configMenu, "cfg", []);
	}
	if (lib.extensionMenu) {
		bindConfigNode(lib.extensionMenu, "ext", []);
	}
	if (lib.mode) {
		for (const [mode, info] of Object.entries(lib.mode)) {
			if (!info || typeof info !== "object") {
				continue;
			}
			if (typeof info.name === "string") {
				const key = configKey("mode", [mode, "name"]);
				info._i18n = { ...(info._i18n || {}), name: key };
				if (!catalogs.zh[key]) {
					catalogs.zh[key] = info.name;
				}
			}
			if (info.config) {
				bindConfigNode(info.config, "mode", [mode, "config"]);
			}
			if (info.connect) {
				bindConfigNode(info.connect, "mode", [mode, "connect"]);
			}
		}
	}
	rebuildSourceIndex();
}

/**
 * @param {object} config
 * @param {"name" | "intro"} field
 * @param {string} [fallback]
 * @returns {string}
 */
export function configText(config, field, fallback) {
	const source = fallback ?? config?.[field] ?? "";
	const key = config?._i18n?.[field];
	if (key) {
		return resolveTranslation(key, source);
	}
	return translateText(source);
}

/**
 * @param {object} config
 * @param {string} value
 * @param {string} [fallback]
 * @returns {string}
 */
export function configItemText(config, value, fallback) {
	const source = fallback ?? config?.item?.[value] ?? value;
	const key = config?._i18n?.item?.[value];
	if (key) {
		return resolveTranslation(key, source);
	}
	return translateText(source);
}

let displayLookupInstalled = false;

/**
 * Route later innerHTML assignments through the dictionary when English is active.
 */
export function installDisplayLookup() {
	if (displayLookupInstalled || typeof Element === "undefined") {
		return;
	}
	const descriptor = Object.getOwnPropertyDescriptor(Element.prototype, "innerHTML");
	if (!descriptor?.set || !descriptor?.get) {
		return;
	}
	Object.defineProperty(HTMLElement.prototype, "innerHTML", {
		configurable: true,
		enumerable: descriptor.enumerable,
		get() {
			return descriptor.get.call(this);
		},
		set(value) {
			if (language !== "zh" && typeof value === "string" && /[\u4e00-\u9fff]/.test(value)) {
				this._i18nSource = value;
				descriptor.set.call(this, translateText(value));
				return;
			}
			descriptor.set.call(this, value);
		},
	});
	displayLookupInstalled = true;
}

export function applyDocumentLanguage() {
	if (typeof document === "undefined") {
		return;
	}
	document.documentElement.lang = language === "en" ? "en" : "zh-CN";
	document.title = language === "en" ? "Noname" : "无名杀";
	syncEnglishLayout();
}

function syncEnglishLayout() {
	const existing = document.getElementById("en-layout");
	if (language !== "en") {
		if (existing) {
			existing.remove();
		}
		return;
	}
	const link = existing || document.createElement("link");
	link.id = "en-layout";
	link.rel = "stylesheet";
	link.href = "layout/default/en.css";
	document.head.appendChild(link);
}

let languageSwitcherMounted = false;

/**
 * Show a bilingual language switcher that does not depend on menu labels.
 */
export function mountLanguageSwitcher() {
	if (languageSwitcherMounted || typeof document === "undefined") {
		return;
	}
	languageSwitcherMounted = true;

	if (!document.getElementById("language-switch-style")) {
		const style = document.createElement("style");
		style.id = "language-switch-style";
		style.textContent = `
#language-switch {
	position: fixed;
	bottom: calc(10px + env(safe-area-inset-bottom, 0px));
	right: calc(10px + env(safe-area-inset-right, 0px));
	left: auto;
	transform: none;
	z-index: 200;
	display: flex;
	align-items: stretch;
	gap: 0;
	padding: 3px;
	border-radius: 18px;
	background: rgba(0, 0, 0, 0.62);
	box-shadow: 0 0 0 1px rgba(255, 255, 255, 0.28), 0 2px 8px rgba(0, 0, 0, 0.35);
	pointer-events: auto;
}
#language-switch button {
	position: relative;
	display: inline-block;
	min-width: 64px;
	min-height: 32px;
	margin: 0;
	padding: 0 10px;
	border: 0;
	border-radius: 15px;
	background: transparent;
	color: rgba(255, 255, 255, 0.82);
	font: 600 14px/32px Helvetica, Arial, sans-serif;
	cursor: pointer;
}
#language-switch button.active {
	background: rgb(0, 133, 255);
	color: #fff;
}
`;
		document.head.appendChild(style);
	}

	const bar = document.createElement("div");
	bar.id = "language-switch";
	bar.setAttribute("role", "group");
	bar.setAttribute("aria-label", "Language");

	for (const [code, label] of Object.entries(languages)) {
		const button = document.createElement("button");
		button.type = "button";
		button.dataset.language = code;
		button.textContent = label;
		if (code === language) {
			button.classList.add("active");
			button.setAttribute("aria-pressed", "true");
		} else {
			button.setAttribute("aria-pressed", "false");
		}
		button.addEventListener("click", event => {
			event.preventDefault();
			event.stopPropagation();
			void switchLanguage(code);
		});
		bar.appendChild(button);
	}

	document.body.appendChild(bar);
}

/**
 * @param {string} next
 */
async function switchLanguage(next) {
	const lang = next === "en" ? "en" : "zh";
	if (lang === language) {
		return;
	}
	const { game } = await import("noname");
	game.saveConfig("language", lang);
	game.reload();
}

async function loadCatalogFiles(lang) {
	const modules =
		lang === "zh"
			? await Promise.all([
					import("../../locale/zh/ui.js"),
					import("../../locale/zh/config.js"),
					import("../../locale/zh/phrases.js"),
				])
			: await Promise.all([
					import("../../locale/en/core.js"),
					import("../../locale/en/package.js"),
					import("../../locale/en/ui.js"),
					import("../../locale/en/config.js"),
					import("../../locale/en/standard.js"),
					import("../../locale/en/extra.js"),
					import("../../locale/en/shenhua.js"),
					import("../../locale/en/identity.js"),
					import("../../locale/en/extra_character.js"),
					import("../../locale/en/refresh.js"),
					import("../../locale/en/sp.js"),
					import("../../locale/en/sp2.js"),
					import("../../locale/en/yijiang.js"),
					import("../../locale/en/newjiang.js"),
					import("../../locale/en/onlyOL.js"),
					import("../../locale/en/yingbian.js"),
					import("../../locale/en/clan.js"),
					import("../../locale/en/huicui.js"),
					import("../../locale/en/xianding.js"),
					import("../../locale/en/mobile.js"),
					import("../../locale/en/shiji.js"),
					import("../../locale/en/sb.js"),
					import("../../locale/en/bingshi.js"),
					import("../../locale/en/tw.js"),
					import("../../locale/en/collab.js"),
					import("../../locale/en/old.js"),
					import("../../locale/en/offline.js"),
					import("../../locale/en/jsrg.js"),
					import("../../locale/en/sxrm.js"),
					import("../../locale/en/sixiang.js"),
					import("../../locale/en/diy.js"),
					import("../../locale/en/key.js"),
					import("../../locale/en/card_rest.js"),
					import("../../locale/en/mode_boss.js"),
					import("../../locale/en/mode_brawl.js"),
					import("../../locale/en/mode_chess.js"),
					import("../../locale/en/mode_doudizhu.js"),
					import("../../locale/en/mode_guozhan.js"),
					import("../../locale/en/mode_single.js"),
					import("../../locale/en/mode_stone.js"),
					import("../../locale/en/mode_tafang.js"),
					import("../../locale/en/mode_versus.js"),
					import("../../locale/en/poptip.js"),
					import("../../locale/en/zhanfa.js"),
					import("../../locale/en/phrases.js"),
				]);
	for (const mod of modules) {
		if (mod.phrases) {
			registerPhrases(lang, mod.phrases);
		}
		registerLocale(lang, mod.default || mod);
	}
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
	await loadCatalogFiles("zh");
	if (lang !== "zh") {
		await loadCatalogFiles(lang);
		installDisplayLookup();
	}
	applyDocumentLanguage();
	return lang;
}
