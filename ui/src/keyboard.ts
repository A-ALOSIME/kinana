export interface KeyboardShortcutContext {
  unlocked: boolean;
  selectionMode: boolean;
  selectedCount: number;
  hasOpenDialog: boolean;
  target: EventTarget | null;
}

export interface KeyboardEventLike {
  key: string;
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
  defaultPrevented?: boolean;
  target?: EventTarget | null;
  currentTarget?: EventTarget | null;
}

interface ElementLike {
  tagName?: string;
  isContentEditable?: boolean;
  getAttribute?: (name: string) => string | null;
  closest?: (selector: string) => unknown;
}

export function isEditableTarget(target: EventTarget | null | undefined): boolean {
  if (!target || typeof target !== "object") return false;
  const el = target as ElementLike;
  const tag = typeof el.tagName === "string" ? el.tagName.toUpperCase() : "";
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") {
    return true;
  }
  if (el.isContentEditable) {
    return true;
  }
  if (typeof el.getAttribute === "function") {
    const role = el.getAttribute("role");
    const contentEditable = el.getAttribute("contenteditable");
    if (role === "textbox" || (contentEditable !== null && contentEditable !== "false")) {
      return true;
    }
  }
  if (typeof el.closest === "function") {
    if (el.closest('input, textarea, select, [contenteditable=""], [contenteditable="true"], [role="textbox"]')) {
      return true;
    }
  }
  return false;
}

function isKeyCodeOrChar(e: KeyboardEventLike, code: string, char: string): boolean {
  return e.code === code || e.key.toLowerCase() === char;
}

function isKeyA(e: KeyboardEventLike): boolean {
  return isKeyCodeOrChar(e, "KeyA", "a");
}

export function shouldHandleSelectAllShortcut(
  e: KeyboardEventLike,
  ctx: KeyboardShortcutContext
): boolean {
  if (!ctx.unlocked || !ctx.selectionMode || ctx.hasOpenDialog) return false;
  if (e.defaultPrevented || e.altKey || e.shiftKey) return false;
  if (!(e.ctrlKey || e.metaKey)) return false;
  if (isEditableTarget(ctx.target)) return false;
  return isKeyA(e);
}

export function shouldHandleDeleteSelectionShortcut(
  e: KeyboardEventLike,
  ctx: KeyboardShortcutContext
): boolean {
  if (!ctx.unlocked || !ctx.selectionMode || ctx.selectedCount <= 0 || ctx.hasOpenDialog) {
    return false;
  }
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return false;
  if (isEditableTarget(ctx.target)) return false;
  return e.key === "Delete";
}

export function shouldHandleSelectionEscape(
  e: KeyboardEventLike,
  ctx: KeyboardShortcutContext
): boolean {
  if (!ctx.unlocked || !ctx.selectionMode || ctx.hasOpenDialog) return false;
  if (e.defaultPrevented) return false;
  return e.key === "Escape";
}

export function getZoomActionFromKeyboardEvent(
  e: KeyboardEventLike
): "in" | "out" | "reset" | null {
  if (e.defaultPrevented || e.altKey) return null;
  if (!(e.ctrlKey || e.metaKey)) return null;
  if (e.key === "=" || e.key === "+" || e.code === "Equal" || e.code === "NumpadAdd") {
    return "in";
  }
  if (e.key === "-" || e.code === "Minus" || e.code === "NumpadSubtract") {
    return "out";
  }
  if (e.key === "0" || e.code === "Digit0" || e.code === "Numpad0") {
    return "reset";
  }
  return null;
}

export function shouldActivateServiceCard(e: KeyboardEventLike): boolean {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return false;
  if (e.key !== "Enter" && e.key !== " ") return false;
  if (e.target && e.currentTarget && e.target !== e.currentTarget) return false;
  return true;
}

export type DestructiveDialogArrowTarget = "delete" | "cancel";

/**
 * Resolves visual arrow navigation inside the destructive confirmation dialog
 * matching active text direction (RTL: Delete right, Cancel left; LTR: Delete left, Cancel right),
 * strictly ignoring modified or editable events.
 */
export function getDestructiveDialogArrowTarget(
  e: KeyboardEventLike,
  target?: EventTarget | null,
  dir: "rtl" | "ltr" = "rtl"
): DestructiveDialogArrowTarget | null {
  if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) {
    return null;
  }
  if (isEditableTarget(target ?? e.target)) {
    return null;
  }
  if (e.key === "ArrowRight") {
    return dir === "rtl" ? "delete" : "cancel";
  }
  if (e.key === "ArrowLeft") {
    return dir === "rtl" ? "cancel" : "delete";
  }
  return null;
}

/**
 * Returns true when a Ctrl+A / Cmd+A event targets non-editable application UI
 * (such as open dialogs or main service containers) where browser native Select All
 * would otherwise highlight unrelated UI text. Editable controls always remain exempt.
 */
export function shouldPreventNativeSelectAll(
  e: KeyboardEventLike,
  target?: EventTarget | null
): boolean {
  if (e.defaultPrevented || e.altKey || e.shiftKey) return false;
  if (!(e.ctrlKey || e.metaKey)) return false;
  if (isEditableTarget(target ?? e.target)) return false;
  return isKeyA(e);
}

/**
 * Clears any existing non-editable document text selection (e.g. before entering selection mode
 * or opening dialogs), strictly preserving active text selections inside editable fields.
 */
export function clearNonEditableDocumentSelection(doc?: Document | null): boolean {
  const d = doc ?? (typeof document !== "undefined" ? document : null);
  if (!d) return false;
  if (isEditableTarget(d.activeElement)) return false;
  const sel = d.defaultView?.getSelection?.() ?? (typeof window !== "undefined" ? window.getSelection?.() : null);
  if (!sel || sel.rangeCount === 0) return false;
  const resolveElement = (node: Node | null | undefined): EventTarget | null =>
    node ? (node.nodeType === 1 ? node : node.parentElement) : null;
  if (
    isEditableTarget(resolveElement(sel.anchorNode)) ||
    isEditableTarget(resolveElement(sel.focusNode))
  ) {
    return false;
  }
  sel.removeAllRanges();
  return true;
}

export type KinanaGlobalShortcut =
  | "search"
  | "new-item"
  | "lock"
  | "settings"
  | "view-grid"
  | "view-list"
  | "toggle-titles"
  | "toggle-sort"
  | "toggle-selection"
  | "export-vault"
  | "import-vault"
  | "external-import"
  | "open-folder"
  | "edit-service";

function isDigitKey(e: KeyboardEventLike, digit: "1" | "2"): boolean {
  const arabicDigit = digit === "1" ? "١" : "٢";
  return (
    e.code === `Digit${digit}` ||
    e.code === `Numpad${digit}` ||
    e.key === digit ||
    e.key === arabicDigit
  );
}

function isCommaKey(e: KeyboardEventLike): boolean {
  return e.code === "Comma" || e.key === "," || e.key === "و";
}

/**
 * Resolves intentional Kinana desktop shortcuts across Windows, macOS, Linux,
 * and non-Latin (e.g. Arabic) keyboard layouts.
 */
export function getKinanaGlobalShortcut(
  e: KeyboardEventLike
): KinanaGlobalShortcut | null {
  if (e.defaultPrevented || e.altKey) return null;

  if (!e.ctrlKey && !e.metaKey && !e.shiftKey) {
    if (e.key === "F2" || e.code === "F2") {
      return isEditableTarget(e.target) ? null : "edit-service";
    }
    return null;
  }

  if (!(e.ctrlKey || e.metaKey)) return null;

  if (e.shiftKey) {
    if (isKeyCodeOrChar(e, "KeyS", "s")) return "toggle-sort";
    if (isKeyCodeOrChar(e, "KeyO", "o")) return "open-folder";
    return null;
  }

  if (isKeyCodeOrChar(e, "KeyF", "f")) return "search";
  if (isKeyCodeOrChar(e, "KeyN", "n")) return "new-item";
  if (isKeyCodeOrChar(e, "KeyL", "l")) return "lock";
  if (isCommaKey(e)) return "settings";
  if (isDigitKey(e, "1")) return "view-grid";
  if (isDigitKey(e, "2")) return "view-list";
  if (isKeyCodeOrChar(e, "KeyT", "t")) return "toggle-titles";
  if (isKeyCodeOrChar(e, "KeyB", "b")) return "toggle-selection";
  if (isKeyCodeOrChar(e, "KeyE", "e")) return "export-vault";
  if (isKeyCodeOrChar(e, "KeyO", "o")) return "import-vault";
  if (isKeyCodeOrChar(e, "KeyI", "i")) return "external-import";
  return null;
}

/**
 * Returns true for native browser/WebView shortcuts (reload, print, save, view source,
 * browser find-next, history/tabs navigation, and devtools) that should be suppressed so
 * Kinana behaves strictly as a secure desktop vault while preserving standard text editing
 * shortcuts (`Ctrl/Cmd + C, V, X, A, Z, Y`) and active Kinana global shortcuts.
 */
export function shouldBlockBrowserShortcut(e: KeyboardEventLike): boolean {
  if (e.defaultPrevented) return false;

  const key = e.key;
  if (
    key === "F3" ||
    key === "F5" ||
    key === "F7" ||
    key === "F12" ||
    key === "BrowserBack" ||
    key === "BrowserForward" ||
    key === "BrowserRefresh"
  ) {
    return true;
  }

  if (e.altKey && (key === "ArrowLeft" || key === "ArrowRight")) {
    return true;
  }

  if (
    e.metaKey &&
    e.altKey &&
    (isKeyCodeOrChar(e, "KeyI", "i") ||
      isKeyCodeOrChar(e, "KeyJ", "j") ||
      isKeyCodeOrChar(e, "KeyC", "c") ||
      isKeyCodeOrChar(e, "KeyU", "u"))
  ) {
    return true;
  }

  if (!(e.ctrlKey || e.metaKey) || e.altKey) return false;

  if (e.shiftKey) {
    return (
      isKeyCodeOrChar(e, "KeyI", "i") ||
      isKeyCodeOrChar(e, "KeyJ", "j") ||
      isKeyCodeOrChar(e, "KeyC", "c") ||
      isKeyCodeOrChar(e, "KeyR", "r") ||
      isKeyCodeOrChar(e, "KeyP", "p") ||
      isKeyCodeOrChar(e, "KeyF", "f") ||
      isKeyCodeOrChar(e, "KeyG", "g") ||
      isKeyCodeOrChar(e, "KeyN", "n") ||
      isKeyCodeOrChar(e, "KeyT", "t") ||
      isKeyCodeOrChar(e, "KeyW", "w") ||
      isKeyCodeOrChar(e, "KeyB", "b") ||
      key === "Delete"
    );
  }

  return (
    isKeyCodeOrChar(e, "KeyR", "r") ||
    isKeyCodeOrChar(e, "KeyP", "p") ||
    isKeyCodeOrChar(e, "KeyS", "s") ||
    isKeyCodeOrChar(e, "KeyU", "u") ||
    isKeyCodeOrChar(e, "KeyG", "g") ||
    isKeyCodeOrChar(e, "KeyH", "h") ||
    isKeyCodeOrChar(e, "KeyJ", "j") ||
    isKeyCodeOrChar(e, "KeyW", "w") ||
    isKeyCodeOrChar(e, "KeyD", "d") ||
    isKeyCodeOrChar(e, "KeyK", "k")
  );
}

export interface ShortcutGuideItem {
  id: string;
  labelKey: string;
  combos: readonly (readonly string[])[];
}

export interface ShortcutGuideGroup {
  id: "view" | "services" | "vault";
  titleKey: string;
  items: readonly ShortcutGuideItem[];
}

export function isApplePlatform(platformHint?: string): boolean {
  const raw =
    platformHint ??
    (typeof navigator !== "undefined"
      ? `${navigator.platform ?? ""} ${navigator.userAgent ?? ""}`
      : "");
  return /mac|iphone|ipad|ipod/i.test(raw);
}

export function resolveShortcutKeyTokens(
  combo: readonly string[],
  applePlatform: boolean
): string[] {
  return combo.map((token) => (token === "MOD" ? (applePlatform ? "Cmd" : "Ctrl") : token));
}

export const KEYBOARD_SHORTCUT_GROUPS: readonly ShortcutGuideGroup[] = [
  {
    id: "view",
    titleKey: "settings.shortcuts.groups.view",
    items: [
      { id: "search", labelKey: "settings.shortcuts.items.search", combos: [["MOD", "F"]] },
      { id: "viewGrid", labelKey: "settings.shortcuts.items.viewGrid", combos: [["MOD", "1"]] },
      { id: "viewList", labelKey: "settings.shortcuts.items.viewList", combos: [["MOD", "2"]] },
      { id: "toggleTitles", labelKey: "settings.shortcuts.items.toggleTitles", combos: [["MOD", "T"]] },
      { id: "toggleSort", labelKey: "settings.shortcuts.items.toggleSort", combos: [["MOD", "Shift", "S"]] },
      { id: "zoomIn", labelKey: "settings.shortcuts.items.zoomIn", combos: [["MOD", "="]] },
      { id: "zoomOut", labelKey: "settings.shortcuts.items.zoomOut", combos: [["MOD", "-"]] },
      { id: "zoomReset", labelKey: "settings.shortcuts.items.zoomReset", combos: [["MOD", "0"]] },
      { id: "fullscreen", labelKey: "settings.shortcuts.items.fullscreen", combos: [["F11"]] },
    ],
  },
  {
    id: "services",
    titleKey: "settings.shortcuts.groups.services",
    items: [
      { id: "newService", labelKey: "settings.shortcuts.items.newService", combos: [["MOD", "N"]] },
      { id: "newAccount", labelKey: "settings.shortcuts.items.newAccount", combos: [["MOD", "N"]] },
      { id: "editService", labelKey: "settings.shortcuts.items.editService", combos: [["F2"]] },
      { id: "toggleSelection", labelKey: "settings.shortcuts.items.toggleSelection", combos: [["MOD", "B"]] },
      { id: "selectAll", labelKey: "settings.shortcuts.items.selectAll", combos: [["MOD", "A"]] },
      { id: "deleteItem", labelKey: "settings.shortcuts.items.deleteItem", combos: [["Delete"]] },
      { id: "escapeClose", labelKey: "settings.shortcuts.items.escapeClose", combos: [["Esc"]] },
    ],
  },
  {
    id: "vault",
    titleKey: "settings.shortcuts.groups.vault",
    items: [
      { id: "settings", labelKey: "settings.shortcuts.items.settings", combos: [["MOD", ","]] },
      { id: "exportVault", labelKey: "settings.shortcuts.items.exportVault", combos: [["MOD", "E"]] },
      { id: "importVault", labelKey: "settings.shortcuts.items.importVault", combos: [["MOD", "O"]] },
      { id: "externalImport", labelKey: "settings.shortcuts.items.externalImport", combos: [["MOD", "I"]] },
      { id: "openFolder", labelKey: "settings.shortcuts.items.openFolder", combos: [["MOD", "Shift", "O"]] },
      { id: "lock", labelKey: "settings.shortcuts.items.lock", combos: [["MOD", "L"]] },
    ],
  },
];
