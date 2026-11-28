import type { PopularServicePreset } from "@/data/popularServices";

export type ExternalImportSourceHint =
  | "auto"
  | "chromium"
  | "firefox"
  | "safari"
  | "bitwarden"
  | "managers";

export interface ExternalImportPreviewAccount {
  entry_id: string;
  label: string;
  raw_username: string;
  raw_email: string;
  url: string | null;
  has_password: boolean;
  has_notes: boolean;
  looks_like_email: boolean;
  is_duplicate: boolean;
  duplicate_reason: string | null;
}

export interface ExternalImportPreviewGroup {
  group_key: string;
  service_name: string;
  preset_id: string | null;
  existing_service_id: string | null;
  existing_service_name: string | null;
  accounts: ExternalImportPreviewAccount[];
}

export interface ExternalImportPreview {
  import_id: string;
  detected_format: string;
  source_file_name: string;
  total_parsed: number;
  skipped_unsupported: number;
  groups: ExternalImportPreviewGroup[];
}

export interface CommitExternalImportResult {
  added_accounts: number;
  added_services: number;
  merged_services: number;
  skipped_duplicates: number;
  source_file_name: string;
  vault_summary: unknown;
}

export interface ExternalImportSelectionStats {
  selectedAccounts: number;
  selectedServices: number;
  skippedDuplicates: number;
}

/**
 * Builds the initial set of selected entry IDs from a preview.
 * Duplicate accounts are excluded automatically when `skipDuplicates` is enabled.
 */
export function createInitialSelectedEntryIds(
  preview: ExternalImportPreview,
  skipDuplicates: boolean
): Set<string> {
  const ids = new Set<string>();
  for (const group of preview.groups) {
    for (const acc of group.accounts) {
      if (!skipDuplicates || !acc.is_duplicate) {
        ids.add(acc.entry_id);
      }
    }
  }
  return ids;
}

/**
 * Updates selection for a single imported entry.
 */
export function toggleEntrySelection(
  current: Set<string>,
  entryId: string,
  checked: boolean
): Set<string> {
  const next = new Set(current);
  if (checked) {
    next.add(entryId);
  } else {
    next.delete(entryId);
  }
  return next;
}

/**
 * Updates selection for every account within a single grouped service.
 */
export function toggleGroupSelection(
  current: Set<string>,
  group: ExternalImportPreviewGroup,
  checked: boolean,
  skipDuplicates: boolean
): Set<string> {
  const next = new Set(current);
  for (const acc of group.accounts) {
    if (checked) {
      if (!skipDuplicates || !acc.is_duplicate) {
        next.add(acc.entry_id);
      }
    } else {
      next.delete(acc.entry_id);
    }
  }
  return next;
}

/**
 * Synchronizes selected entry IDs when toggling the `skipDuplicates` policy.
 */
export function applySkipDuplicatesToggle(
  current: Set<string>,
  preview: ExternalImportPreview,
  skipDuplicates: boolean
): Set<string> {
  const next = new Set(current);
  for (const group of preview.groups) {
    for (const acc of group.accounts) {
      if (acc.is_duplicate) {
        if (skipDuplicates) {
          next.delete(acc.entry_id);
        } else {
          next.add(acc.entry_id);
        }
      }
    }
  }
  return next;
}

/**
 * Summarizes live selection counts for Step 2 metrics and CTA state.
 */
export function computePreviewStats(
  preview: ExternalImportPreview,
  selected: Set<string>
): ExternalImportSelectionStats {
  let selectedAccounts = 0;
  let selectedServices = 0;
  let skippedDuplicates = 0;

  for (const group of preview.groups) {
    let groupHasSelected = false;
    for (const acc of group.accounts) {
      if (selected.has(acc.entry_id)) {
        selectedAccounts += 1;
        groupHasSelected = true;
      } else if (acc.is_duplicate) {
        skippedDuplicates += 1;
      }
    }
    if (groupHasSelected) {
      selectedServices += 1;
    }
  }

  return { selectedAccounts, selectedServices, skippedDuplicates };
}

/**
 * Collects studio covers / SVG fallbacks ONLY for newly created services matched to `POPULAR_SERVICES`.
 */
export async function buildPresetIconMap(
  preview: ExternalImportPreview,
  selected: Set<string>,
  presets: PopularServicePreset[],
  loadCovers: () => Promise<Record<string, string>>,
  fallbackSvg: (preset: PopularServicePreset) => string
): Promise<Record<string, string>> {
  const neededPresetIds = new Set<string>();
  for (const group of preview.groups) {
    if (!group.existing_service_id && group.preset_id) {
      const hasSelected = group.accounts.some((a) => selected.has(a.entry_id));
      if (hasSelected) {
        neededPresetIds.add(group.preset_id);
      }
    }
  }

  if (neededPresetIds.size === 0) {
    return {};
  }

  const covers = await loadCovers();
  const presetById = new Map<string, PopularServicePreset>();
  for (const preset of presets) {
    presetById.set(preset.id, preset);
  }

  const result: Record<string, string> = {};
  for (const pid of neededPresetIds) {
    if (covers[pid]) {
      result[pid] = covers[pid];
    } else {
      const preset = presetById.get(pid);
      if (preset) {
        result[pid] = fallbackSvg(preset);
      }
    }
  }
  return result;
}

export type ExternalImportStatusFilter = "all" | "new" | "duplicates";

export interface ExternalImportFilterCounts {
  all: number;
  newCount: number;
  duplicatesCount: number;
}

export function computeFilterCounts(preview: ExternalImportPreview): ExternalImportFilterCounts {
  let all = 0;
  let newCount = 0;
  let duplicatesCount = 0;
  for (const group of preview.groups) {
    for (const acc of group.accounts) {
      all += 1;
      if (acc.is_duplicate) {
        duplicatesCount += 1;
      } else {
        newCount += 1;
      }
    }
  }
  return { all, newCount, duplicatesCount };
}

export interface GroupCheckboxState {
  checked: boolean;
  indeterminate: boolean;
  allSelectableChecked: boolean;
  selectedCount: number;
  totalCount: number;
}

export function getGroupCheckboxState(
  group: ExternalImportPreviewGroup,
  selected: Set<string>,
  skipDuplicates: boolean
): GroupCheckboxState {
  const totalCount = group.accounts.length;
  let selectedCount = 0;
  let selectableCount = 0;
  let selectableSelectedCount = 0;

  for (const acc of group.accounts) {
    const isSel = selected.has(acc.entry_id);
    if (isSel) selectedCount += 1;
    if (!skipDuplicates || !acc.is_duplicate) {
      selectableCount += 1;
      if (isSel) selectableSelectedCount += 1;
    }
  }

  return {
    checked: totalCount > 0 && selectedCount === totalCount,
    indeterminate: selectedCount > 0 && selectedCount < totalCount,
    allSelectableChecked: selectableCount > 0 && selectableSelectedCount === selectableCount,
    selectedCount,
    totalCount,
  };
}

function foldSearchText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

export function filterPreviewGroups(
  groups: ExternalImportPreviewGroup[],
  query: string,
  statusFilter: ExternalImportStatusFilter
): ExternalImportPreviewGroup[] {
  const normalizedQuery = foldSearchText(query);
  const out: ExternalImportPreviewGroup[] = [];

  for (const group of groups) {
    const serviceMatches =
      normalizedQuery.length > 0 &&
      (foldSearchText(group.service_name).includes(normalizedQuery) ||
        (group.existing_service_name
          ? foldSearchText(group.existing_service_name).includes(normalizedQuery)
          : false));

    const matchedAccounts = group.accounts.filter((acc) => {
      if (statusFilter === "new" && acc.is_duplicate) return false;
      if (statusFilter === "duplicates" && !acc.is_duplicate) return false;
      if (!normalizedQuery || serviceMatches) return true;

      return (
        foldSearchText(acc.label).includes(normalizedQuery) ||
        foldSearchText(acc.raw_username).includes(normalizedQuery) ||
        foldSearchText(acc.raw_email).includes(normalizedQuery) ||
        (acc.url ? foldSearchText(acc.url).includes(normalizedQuery) : false)
      );
    });

    if (matchedAccounts.length > 0) {
      out.push({ ...group, accounts: matchedAccounts });
    }
  }

  return out;
}

export function isTechnicalUri(url: string | null | undefined): boolean {
  if (!url) return false;
  const lower = url.trim().toLowerCase();
  return (
    lower.startsWith("chrome://") ||
    lower.startsWith("edge://") ||
    lower.startsWith("about:") ||
    lower.startsWith("moz-extension://") ||
    lower.startsWith("chrome-extension://") ||
    lower.startsWith("android://") ||
    lower.startsWith("androidapp://")
  );
}
