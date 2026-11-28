import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { POPULAR_SERVICES, generateBrandVectorSvg } from "../src/data/popularServices.ts";
import {
  applySkipDuplicatesToggle,
  buildPresetIconMap,
  computeFilterCounts,
  computePreviewStats,
  createInitialSelectedEntryIds,
  filterPreviewGroups,
  getGroupCheckboxState,
  isTechnicalUri,
  toggleEntrySelection,
  toggleGroupSelection,
} from "../src/externalImport.ts";
import { localizeBackendMessage } from "../src/i18n/errorMapper.ts";
import { createKinanaI18n } from "../src/i18n/index.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uiRoot = path.resolve(__dirname, "..");

const SAMPLE_PREVIEW = {
  import_id: "imp-1",
  detected_format: "Chrome / Edge CSV",
  source_file_name: "chrome.csv",
  total_parsed: 4,
  skipped_unsupported: 1,
  groups: [
    {
      group_key: "existing:srv-google",
      service_name: "Google / Gmail",
      preset_id: "google",
      existing_service_id: "srv-google",
      existing_service_name: "جوجل",
      accounts: [
        {
          entry_id: "e1",
          label: "ahmad@gmail.com",
          raw_username: "ahmad@gmail.com",
          raw_email: "",
          url: "https://accounts.google.com",
          has_password: true,
          has_notes: false,
          looks_like_email: true,
          is_duplicate: true,
          duplicate_reason: "existing_account",
        },
        {
          entry_id: "e2",
          label: "Work Mail",
          raw_username: "work@gmail.com",
          raw_email: "",
          url: "https://mail.google.com",
          has_password: true,
          has_notes: true,
          looks_like_email: true,
          is_duplicate: false,
          duplicate_reason: null,
        },
      ],
    },
    {
      group_key: "preset:github",
      service_name: "GitHub",
      preset_id: "github",
      existing_service_id: null,
      existing_service_name: null,
      accounts: [
        {
          entry_id: "e3",
          label: "a-alosime",
          raw_username: "a-alosime",
          raw_email: "",
          url: "https://github.com",
          has_password: true,
          has_notes: false,
          looks_like_email: false,
          is_duplicate: false,
          duplicate_reason: null,
        },
      ],
    },
    {
      group_key: "domain:custom.org",
      service_name: "Custom",
      preset_id: null,
      existing_service_id: null,
      existing_service_name: null,
      accounts: [
        {
          entry_id: "e4",
          label: "admin@custom.org",
          raw_username: "admin@custom.org",
          raw_email: "",
          url: "https://custom.org",
          has_password: true,
          has_notes: false,
          looks_like_email: true,
          is_duplicate: false,
          duplicate_reason: null,
        },
      ],
    },
  ],
};

test("External import selection, duplicate skipping, and group toggles behave consistently", () => {
  // Initial selection excludes duplicates when skipDuplicates=true
  let selected = createInitialSelectedEntryIds(SAMPLE_PREVIEW, true);
  assert.deepEqual([...selected].sort(), ["e2", "e3", "e4"]);
  assert.deepEqual(computePreviewStats(SAMPLE_PREVIEW, selected), {
    selectedAccounts: 3,
    selectedServices: 3,
    skippedDuplicates: 1,
  });

  // Toggling skipDuplicates OFF restores the duplicate entry
  selected = applySkipDuplicatesToggle(selected, SAMPLE_PREVIEW, false);
  assert.deepEqual([...selected].sort(), ["e1", "e2", "e3", "e4"]);
  assert.deepEqual(computePreviewStats(SAMPLE_PREVIEW, selected), {
    selectedAccounts: 4,
    selectedServices: 3,
    skippedDuplicates: 0,
  });

  // Toggling skipDuplicates back ON deselects duplicates again
  selected = applySkipDuplicatesToggle(selected, SAMPLE_PREVIEW, true);
  assert.deepEqual([...selected].sort(), ["e2", "e3", "e4"]);

  // Group toggle disables group cleanly
  selected = toggleGroupSelection(selected, SAMPLE_PREVIEW.groups[0], false, true);
  assert.deepEqual([...selected].sort(), ["e3", "e4"]);
  assert.equal(computePreviewStats(SAMPLE_PREVIEW, selected).selectedServices, 2);

  // Entry toggle re-enables e2 cleanly
  selected = toggleEntrySelection(selected, "e2", true);
  assert.deepEqual([...selected].sort(), ["e2", "e3", "e4"]);
});

test("buildPresetIconMap resolves studio covers or vector SVGs solely for new preset services", async () => {
  const selected = createInitialSelectedEntryIds(SAMPLE_PREVIEW, true);
  const icons = await buildPresetIconMap(
    SAMPLE_PREVIEW,
    selected,
    POPULAR_SERVICES,
    async () => ({
      github: "data:image/png;base64,MOCK_GITHUB",
      google: "data:image/png;base64,SHOULD_NOT_BE_INCLUDED_FOR_EXISTING",
    }),
    generateBrandVectorSvg
  );

  // Google already exists in vault (`existing_service_id: "srv-google"`), so only new preset services get icons
  assert.deepEqual(Object.keys(icons), ["github"]);
  assert.equal(icons.github, "data:image/png;base64,MOCK_GITHUB");

  // Deselecting github yields empty icon map without loading unused icons
  const withoutGithub = toggleEntrySelection(selected, "e3", false);
  const emptyIcons = await buildPresetIconMap(
    SAMPLE_PREVIEW,
    withoutGithub,
    POPULAR_SERVICES,
    async () => ({}),
    generateBrandVectorSvg
  );
  assert.deepEqual(emptyIcons, {});
});

test("External import backend errors localize cleanly across Arabic and English", () => {
  const arI18n = createKinanaI18n("ar");
  const enI18n = createKinanaI18n("en");

  const encryptedErrEn = localizeBackendMessage(
    "Encrypted Bitwarden JSON exports cannot be imported directly. Export an unencrypted .json or .csv file instead.",
    "externalImport.failedGeneric",
    enI18n.t.bind(enI18n)
  );
  const encryptedErrAr = localizeBackendMessage(
    "Encrypted Bitwarden JSON exports cannot be imported directly. Export an unencrypted .json or .csv file instead.",
    "externalImport.failedGeneric",
    arI18n.t.bind(arI18n)
  );
  assert.ok(encryptedErrEn.includes("Bitwarden"));
  assert.ok(/[\u0600-\u06FF]/.test(encryptedErrAr));

  const tooManyEn = localizeBackendMessage(
    "External import exceeds maximum allowed entry count (20000)",
    "externalImport.failedGeneric",
    enI18n.t.bind(enI18n)
  );
  const tooManyAr = localizeBackendMessage(
    "External import exceeds maximum allowed entry count (20000)",
    "externalImport.failedGeneric",
    arI18n.t.bind(arI18n)
  );
  assert.ok(tooManyEn.includes("20000"));
  assert.ok(tooManyAr.includes("20000") && /[\u0600-\u06FF]/.test(tooManyAr));
});

test("ExternalImportDialog and App.tsx respect Kinana UI, RTL/LTR, dialog focus, and security invariants", () => {
  const dialogSrc = fs.readFileSync(
    path.join(uiRoot, "src/components/ExternalImportDialog.tsx"),
    "utf8"
  );
  const appSrc = fs.readFileSync(path.join(uiRoot, "src/App.tsx"), "utf8");

  assert.ok(!dialogSrc.includes("tracking-tight"), "Dialog must never use tracking-tight on Arabic typography");
  assert.ok(!dialogSrc.includes("sm:text-left"), "Dialog must use logical text-start instead of sm:text-left");
  assert.ok(!dialogSrc.includes("focus:ring-2") && !dialogSrc.includes("focus-visible:ring-2"), "Dialog must use subtle ring-1 focus rings");
  assert.ok(dialogSrc.includes('<bdi dir="ltr">'), "Dialog must wrap filenames/identifiers/URLs in <bdi dir=\"ltr\">");
  assert.ok(!dialogSrc.includes("<Layers"), "Service group headers must not show cluttering stacked Layers icon");
  assert.ok(!dialogSrc.includes("preset.brandColor"), "Service group headers must not show distracting brand color circle");
  assert.ok(!dialogSrc.includes("SOURCE_OPTIONS"), "Step 1 must auto-detect directly without unnecessary source chips");
  assert.ok(dialogSrc.includes('step === "result" ? "sr-only"'), "Step 3 result screen hides outer dialog header visually while preserving accessibility");
  assert.ok(dialogSrc.includes("showSecondaryIdentifier"), "Duplicate primary identifier row must be suppressed when identical to label");
  assert.ok(!dialogSrc.includes("GUIDE_OPTIONS"), "Export guide must stay concise without enumerating brand lists");
  assert.ok(!dialogSrc.includes('<span className="truncate">{t("externalImport.howToExportToggle")}'), "Export guide toggle must avoid truncate clipping Arabic descenders");
  assert.ok(dialogSrc.includes("cancel_external_import"), "Dialog must cancel and scrub backend pending import secrets on close");
  assert.ok(dialogSrc.includes("reveal_last_external_import_file"), "Dialog must wire reveal_last_external_import_file in Step 3");

  assert.ok(appSrc.includes("showExternalImportModal"), "App.tsx must track showExternalImportModal");
  assert.ok(
    appSrc.includes('t("emptyVault.importExternalButton")') &&
      appSrc.includes('t("settings.backup.importExternalButton")') &&
      appSrc.includes('t("toolbar.externalImport")'),
    "App.tsx must expose External Import from Empty Vault, Settings, Toolbar, and Context Menu"
  );
  const arLocale = JSON.parse(
    fs.readFileSync(path.join(uiRoot, "src/i18n/locales/ar.json"), "utf8")
  );
  assert.ok(
    !arLocale.settings.backup.importExternalHint.includes("Chrome") &&
      !arLocale.settings.backup.importExternalHint.includes("Firefox"),
    "Settings external import hint should stay concise without enumerating browser/manager brands"
  );
  assert.ok(
    appSrc.includes("showExternalImportModal ||"),
    "showExternalImportModal must be included in isAnyDialogOpen / isAnyModalActive guards"
  );
  assert.ok(dialogSrc.includes("indeterminate"), "Group checkbox must set native indeterminate state");
  assert.ok(dialogSrc.includes("Maximize2"), "Dialog must support expand toggle for longer previews");
  assert.ok(dialogSrc.includes("Lock"), "Account rows must replace dot masks with a minimal Lock indicator");
  assert.ok(!dialogSrc.includes("••••••••"), "Account rows must not render raw password dot sequences");
  assert.ok(dialogSrc.includes("text-zinc-400"), "Secondary URL text must meet accessible contrast on dark background");
  assert.ok(dialogSrc.includes('variant="ghost"'), "Back button must stay lower weight than primary Import CTA");
  assert.ok(dialogSrc.includes("max-w-4xl"), "Preview modal must expand cleanly on desktop screens");
  assert.ok(
    dialogSrc.includes("const ImportCheckbox") &&
      dialogSrc.includes("<Minus") &&
      dialogSrc.includes('aria-checked={indeterminate ? "mixed" : checked}'),
    "Dialog must render custom tri-state checkboxes with explicit checked, indeterminate Minus, and empty unchecked states"
  );
  assert.ok(!dialogSrc.includes("accent-primary"), "Dialog must not rely on inconsistent native checkbox theming");
  assert.ok(!dialogSrc.includes("opacity-75"), "Unchecked duplicate rows must not fade checkboxes or lower URL contrast");
  assert.ok(
    dialogSrc.includes("sticky top-0 z-10") && dialogSrc.includes("bg-[#141417]"),
    "Service group headers must stick cleanly at top during long group scroll with opaque background"
  );
  assert.ok(
    !dialogSrc.includes('className="rounded-2xl border border-border/70 bg-muted/20 overflow-hidden"'),
    "Group card container must avoid overflow-hidden so CSS position:sticky header works"
  );
  assert.ok(
    dialogSrc.includes("{acc.is_duplicate ? ("),
    "Duplicate rows must merge duplicate reason and field type into a single unified badge"
  );
  assert.ok(!dialogSrc.includes("·"), "Duplicate badge must avoid decorative middle-dot separator");
  assert.ok(!dialogSrc.includes("<Copy"), "Duplicate badge must not show confusing repetitive Copy icon");

  const cssSrc = fs.readFileSync(path.join(uiRoot, "src/index.css"), "utf8");
  assert.ok(cssSrc.includes("color-scheme: dark;"), "Dark root theme must set color-scheme: dark");
});

test("computeFilterCounts, getGroupCheckboxState, filterPreviewGroups, and isTechnicalUri behave cleanly", () => {
  const samplePreview = {
    source_label: "Firefox CSV",
    file_name: "passwords.csv",
    total_parsed: 3,
    new_count: 1,
    duplicate_count: 2,
    groups: [
      {
        group_id: "grp-amazon",
        service_name: "Amazon",
        preset_id: "amazon",
        existing_service_id: "svc-amz",
        existing_service_name: "Amazon",
        new_count: 1,
        duplicate_count: 1,
        accounts: [
          {
            entry_id: "e1",
            label: "AF9.VIP@gmail.com",
            raw_username: "",
            raw_email: "AF9.VIP@gmail.com",
            url: "https://www.amazon.sa",
            suggested_field_type: "email",
            is_duplicate: true,
            duplicate_reason: "existing_account",
          },
          {
            entry_id: "e2",
            label: "new-shopper@example.com",
            raw_username: "",
            raw_email: "new-shopper@example.com",
            url: "https://www.amazon.com",
            suggested_field_type: "email",
            is_duplicate: false,
            duplicate_reason: null,
          },
        ],
      },
      {
        group_id: "grp-fx",
        service_name: "Firefox Accounts",
        preset_id: null,
        existing_service_id: null,
        existing_service_name: null,
        new_count: 0,
        duplicate_count: 1,
        accounts: [
          {
            entry_id: "e3",
            label: "mozilla-user",
            raw_username: "mozilla-user",
            raw_email: "",
            url: "chrome://firefoxaccounts",
            suggested_field_type: "username",
            is_duplicate: true,
            duplicate_reason: "same_file",
          },
        ],
      },
    ],
  };

  assert.deepEqual(computeFilterCounts(samplePreview), {
    all: 3,
    newCount: 1,
    duplicatesCount: 2,
  });

  const noneChecked = getGroupCheckboxState(samplePreview.groups[0], new Set(), true);
  assert.deepEqual(noneChecked, {
    checked: false,
    indeterminate: false,
    allSelectableChecked: false,
    selectedCount: 0,
    totalCount: 2,
  });

  const partial = getGroupCheckboxState(samplePreview.groups[0], new Set(["e2"]), true);
  assert.deepEqual(partial, {
    checked: false,
    indeterminate: true,
    allSelectableChecked: true,
    selectedCount: 1,
    totalCount: 2,
  });

  const allChecked = getGroupCheckboxState(samplePreview.groups[0], new Set(["e1", "e2"]), false);
  assert.deepEqual(allChecked, {
    checked: true,
    indeterminate: false,
    allSelectableChecked: true,
    selectedCount: 2,
    totalCount: 2,
  });

  assert.equal(filterPreviewGroups(samplePreview.groups, "", "new").length, 1);
  assert.equal(filterPreviewGroups(samplePreview.groups, "", "duplicates").length, 2);
  assert.equal(filterPreviewGroups(samplePreview.groups, "firefox", "all").length, 1);
  assert.equal(filterPreviewGroups(samplePreview.groups, "af9.vip", "duplicates").length, 1);

  assert.equal(isTechnicalUri("chrome://firefoxaccounts"), true);
  assert.equal(isTechnicalUri("about:config"), true);
  assert.equal(isTechnicalUri("androidapp://com.example"), true);
  assert.equal(isTechnicalUri("https://www.amazon.sa"), false);
  assert.equal(isTechnicalUri(null), false);
});
