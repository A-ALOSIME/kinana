import * as React from "react";
import { invoke } from "@tauri-apps/api/core";
import { useTranslation } from "react-i18next";
import {
  Check,
  ChevronDown,
  ChevronUp,
  FileSpreadsheet,
  FolderOpen,
  Info,
  Lock,
  Mail,
  Maximize2,
  Minimize2,
  Minus,
  RefreshCw,
  Search,
  ShieldAlert,
  Upload,
  User,
  X,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ActionTooltip } from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  POPULAR_SERVICES,
  generateCinematicCoverSvg,
  loadServiceCovers,
} from "@/data/popularServices";
import { localizeBackendMessage } from "@/i18n/errorMapper";
import {
  type CommitExternalImportResult,
  type ExternalImportPreview,
  type ExternalImportPreviewGroup,
  type ExternalImportStatusFilter,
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
} from "@/externalImport";

export interface ExternalImportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onImportCommitted: (vaultSummary: unknown) => void;
}

type ImportStep = "pick" | "preview" | "result";

interface ImportCheckboxProps {
  checked: boolean;
  indeterminate?: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}

/**
 * Custom accessible tri-state checkbox immune to native OS/WebView2 dark-mode fill artifacts.
 */
const ImportCheckbox: React.FC<ImportCheckboxProps> = ({
  checked,
  indeterminate = false,
  onChange,
  className = "",
}) => {
  const inputRef = React.useRef<HTMLInputElement>(null);

  React.useLayoutEffect(() => {
    if (inputRef.current) {
      inputRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate, checked]);

  const isFilled = indeterminate || checked;

  return (
    <span className={`relative inline-flex items-center justify-center shrink-0 ${className}`}>
      <input
        ref={inputRef}
        type="checkbox"
        checked={checked}
        aria-checked={indeterminate ? "mixed" : checked}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className={`w-4 h-4 rounded-[5px] border flex items-center justify-center transition-colors peer-focus-visible:ring-1 peer-focus-visible:ring-ring/60 peer-focus-visible:ring-offset-1 peer-focus-visible:ring-offset-background ${
          isFilled
            ? "bg-primary border-primary text-primary-foreground"
            : "bg-transparent border-zinc-500 hover:border-zinc-300"
        }`}
      >
        {indeterminate ? (
          <Minus className="w-3 h-3 stroke-[3]" />
        ) : checked ? (
          <Check className="w-3 h-3 stroke-[3]" />
        ) : null}
      </span>
    </span>
  );
};

export const ExternalImportDialog: React.FC<ExternalImportDialogProps> = ({
  open,
  onOpenChange,
  onImportCommitted,
}) => {
  const { t } = useTranslation();

  const [step, setStep] = React.useState<ImportStep>("pick");
  const [showExportGuide, setShowExportGuide] = React.useState<boolean>(false);
  const [isPicking, setIsPicking] = React.useState<boolean>(false);
  const [isCommitting, setIsCommitting] = React.useState<boolean>(false);
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);

  const [preview, setPreview] = React.useState<ExternalImportPreview | null>(null);
  const [selectedIds, setSelectedIds] = React.useState<Set<string>>(() => new Set());
  const [searchQuery, setSearchQuery] = React.useState<string>("");
  const [statusFilter, setStatusFilter] = React.useState<ExternalImportStatusFilter>("all");
  const [isExpanded, setIsExpanded] = React.useState<boolean>(false);
  const [autoClassifyEmails, setAutoClassifyEmails] = React.useState<boolean>(true);
  const [skipDuplicates, setSkipDuplicates] = React.useState<boolean>(true);
  const [commitResult, setCommitResult] = React.useState<CommitExternalImportResult | null>(null);

  const presetMap = React.useMemo(() => {
    const map = new Map<string, (typeof POPULAR_SERVICES)[number]>();
    for (const p of POPULAR_SERVICES) {
      map.set(p.id, p);
    }
    return map;
  }, []);

  const resetLocalState = React.useCallback(() => {
    setStep("pick");
    setShowExportGuide(false);
    setIsPicking(false);
    setIsCommitting(false);
    setErrorMsg(null);
    setPreview(null);
    setSelectedIds(new Set());
    setSearchQuery("");
    setStatusFilter("all");
    setIsExpanded(false);
    setAutoClassifyEmails(true);
    setSkipDuplicates(true);
    setCommitResult(null);
  }, []);

  const handleOpenChange = React.useCallback(
    async (nextOpen: boolean) => {
      if (!nextOpen) {
        if (preview) {
          try {
            await invoke("cancel_external_import");
          } catch {
            // Safe ignore if vault locked concurrently.
          }
        }
        resetLocalState();
      }
      onOpenChange(nextOpen);
    },
    [onOpenChange, preview, resetLocalState]
  );

  // Reset cleanly whenever parent closes dialog externally (e.g. vault lock/auto-lock).
  React.useEffect(() => {
    if (!open) {
      resetLocalState();
    }
  }, [open, resetLocalState]);

  const handlePickFile = async () => {
    setErrorMsg(null);
    setIsPicking(true);
    try {
      const res = await invoke<ExternalImportPreview | null>("pick_and_preview_external_import", {
        sourceHint: "auto",
      });
      if (!res) {
        // User canceled OS file picker.
        return;
      }
      setPreview(res);
      setSelectedIds(createInitialSelectedEntryIds(res, skipDuplicates));
      setStep("preview");
    } catch (err) {
      setErrorMsg(localizeBackendMessage(err, "externalImport.failedGeneric", t));
    } finally {
      setIsPicking(false);
    }
  };

  const handleChooseAnotherFile = async () => {
    if (preview) {
      try {
        await invoke("cancel_external_import");
      } catch {
        // Ignore cleanup failure
      }
    }
    setPreview(null);
    setSelectedIds(new Set());
    setErrorMsg(null);
    setStep("pick");
  };

  const handleCommit = async () => {
    if (!preview || isCommitting) return;
    setErrorMsg(null);
    setIsCommitting(true);

    try {
      const presetIcons = await buildPresetIconMap(
        preview,
        selectedIds,
        POPULAR_SERVICES,
        loadServiceCovers,
        generateCinematicCoverSvg
      );

      const res = await invoke<CommitExternalImportResult>("commit_external_import", {
        payload: {
          import_id: preview.import_id,
          selected_entry_ids: Array.from(selectedIds),
          auto_classify_emails: autoClassifyEmails,
          skip_duplicates: skipDuplicates,
          service_name_overrides: {},
          preset_icons: presetIcons,
        },
      });

      setCommitResult(res);
      setPreview(null);
      setSelectedIds(new Set());
      setStep("result");
      onImportCommitted(res.vault_summary);
    } catch (err) {
      setErrorMsg(localizeBackendMessage(err, "externalImport.failedGeneric", t));
    } finally {
      setIsCommitting(false);
    }
  };

  const handleOpenSourceFolder = async () => {
    try {
      await invoke("reveal_last_external_import_file");
    } catch (err) {
      setErrorMsg(localizeBackendMessage(err, "errors.openFileManagerFailed", t));
    }
  };

  const stats = preview
    ? computePreviewStats(preview, selectedIds)
    : { selectedAccounts: 0, selectedServices: 0, skippedDuplicates: 0 };

  const filterCounts = React.useMemo(
    () => (preview ? computeFilterCounts(preview) : { all: 0, newCount: 0, duplicatesCount: 0 }),
    [preview]
  );

  const filteredGroups = React.useMemo(
    () => (preview ? filterPreviewGroups(preview.groups, searchQuery, statusFilter) : []),
    [preview, searchQuery, statusFilter]
  );

  const handleToggleAll = (checked: boolean) => {
    if (!preview) return;
    const isFiltered = searchQuery.trim().length > 0 || statusFilter !== "all";
    if (!isFiltered) {
      if (checked) {
        setSelectedIds(createInitialSelectedEntryIds(preview, skipDuplicates));
      } else {
        setSelectedIds(new Set());
      }
      return;
    }

    const visibleHasOnlyDuplicates =
      statusFilter === "duplicates" ||
      filteredGroups.every((g) => g.accounts.every((a) => a.is_duplicate));
    const effectiveSkipDuplicates = checked && visibleHasOnlyDuplicates ? false : skipDuplicates;
    if (checked && visibleHasOnlyDuplicates && skipDuplicates) {
      setSkipDuplicates(false);
    }

    setSelectedIds((prev) => {
      let next = new Set(prev);
      for (const grp of filteredGroups) {
        next = toggleGroupSelection(next, grp, checked, effectiveSkipDuplicates);
      }
      return next;
    });
  };

  const handleGroupCheckChange = (group: ExternalImportPreviewGroup, checked: boolean) => {
    const hasOnlyDuplicates =
      group.accounts.length > 0 && group.accounts.every((a) => a.is_duplicate);
    const effectiveSkipDuplicates = checked && hasOnlyDuplicates ? false : skipDuplicates;
    if (checked && hasOnlyDuplicates && skipDuplicates) {
      setSkipDuplicates(false);
    }
    setSelectedIds((prev) =>
      toggleGroupSelection(prev, group, checked, effectiveSkipDuplicates)
    );
  };

  const dialogSizeClass =
    step === "preview"
      ? isExpanded
        ? "w-[94vw] max-w-6xl h-[90vh] flex flex-col p-6 sm:p-7 rounded-3xl bg-card border-2 border-border/80 shadow-2xl overflow-hidden"
        : "w-[calc(100vw-2rem)] max-w-4xl max-h-[90vh] flex flex-col p-6 sm:p-8 rounded-3xl bg-card border-2 border-border/80 shadow-2xl overflow-hidden"
      : "w-[calc(100vw-2rem)] max-w-2xl p-6 sm:p-8 rounded-3xl bg-card border-2 border-border/80 shadow-2xl max-h-[88vh] overflow-y-auto";

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className={dialogSizeClass}>
        <DialogHeader
          className={step === "result" ? "sr-only" : "text-start pe-10 space-y-2 shrink-0"}
        >
          <div className="flex items-start justify-between gap-3">
            <DialogTitle className="text-xl sm:text-2xl font-black font-thamaniah flex items-start gap-3 text-start leading-tight flex-1 min-w-0">
              <FileSpreadsheet className="w-6 h-6 text-primary shrink-0 mt-0.5" />
              <span className="min-w-0 flex-1">{t("externalImport.title")}</span>
            </DialogTitle>
            {step === "preview" && preview && preview.total_parsed >= 10 && (
              <ActionTooltip
                label={t(isExpanded ? "externalImport.collapseModal" : "externalImport.expandModal")}
              >
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  onClick={() => setIsExpanded((prev) => !prev)}
                  aria-label={t(
                    isExpanded ? "externalImport.collapseModal" : "externalImport.expandModal"
                  )}
                  className="h-9 w-9 rounded-xl border-border/70 shrink-0"
                >
                  {isExpanded ? (
                    <Minimize2 className="w-4 h-4" />
                  ) : (
                    <Maximize2 className="w-4 h-4" />
                  )}
                </Button>
              </ActionTooltip>
            )}
          </div>
          <DialogDescription
            className={
              step === "pick"
                ? "text-xs sm:text-sm text-muted-foreground pt-1 text-start leading-relaxed"
                : "sr-only"
            }
          >
            {t("externalImport.description")}
          </DialogDescription>
        </DialogHeader>

        {errorMsg && (
          <div className="p-4 rounded-xl bg-destructive/15 border border-destructive/35 text-destructive-foreground text-sm font-bold flex items-start gap-2.5 text-start">
            <ShieldAlert className="w-5 h-5 text-destructive shrink-0 mt-0.5" />
            <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{errorMsg}</span>
          </div>
        )}

        {/* ================= STEP 1: FILE SELECTION & COLLAPSIBLE GUIDE ================= */}
        {step === "pick" && (
          <div className="space-y-4 pt-2">
            <button
              type="button"
              disabled={isPicking}
              onClick={handlePickFile}
              className="w-full rounded-2xl border-2 border-dashed border-border/80 hover:border-primary/80 bg-muted/20 hover:bg-muted/40 py-9 px-6 flex flex-col items-center justify-center gap-3 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50"
            >
              {isPicking ? (
                <RefreshCw className="w-7 h-7 text-primary animate-spin shrink-0" />
              ) : (
                <Upload className="w-7 h-7 text-primary shrink-0" />
              )}
              <span className="text-sm sm:text-base font-bold text-foreground text-center">
                {isPicking
                  ? t("externalImport.parsingFile")
                  : t("externalImport.pickFileAction")}
              </span>
              {!isPicking && (
                <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
                  <bdi
                    dir="ltr"
                    className="px-2.5 py-0.5 rounded-md border border-border/70 bg-muted/40 font-mono"
                  >
                    .csv
                  </bdi>
                  <bdi
                    dir="ltr"
                    className="px-2.5 py-0.5 rounded-md border border-border/70 bg-muted/40 font-mono"
                  >
                    .json
                  </bdi>
                </div>
              )}
            </button>

            <div className="rounded-2xl bg-muted/30 border border-border/60 overflow-hidden">
              <button
                type="button"
                onClick={() => setShowExportGuide((prev) => !prev)}
                aria-expanded={showExportGuide}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm font-bold text-muted-foreground hover:text-foreground transition-colors text-start cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring/50"
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Info className="w-4 h-4 text-primary shrink-0" />
                  <span className="min-w-0 leading-relaxed py-0.5 text-start">
                    {t("externalImport.howToExportToggle")}
                  </span>
                </span>
                {showExportGuide ? (
                  <ChevronUp className="w-4 h-4 shrink-0" />
                ) : (
                  <ChevronDown className="w-4 h-4 shrink-0" />
                )}
              </button>

              {showExportGuide && (
                <div className="px-4 pb-4 pt-2 border-t border-border/50 space-y-2 text-xs sm:text-sm text-muted-foreground leading-relaxed text-start">
                  <p>{t("externalImport.guides.general")}</p>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-1">
              <Button
                type="button"
                variant="outline"
                disabled={isPicking}
                onClick={() => handleOpenChange(false)}
                className="min-h-11 h-auto py-2.5 px-6 rounded-xl font-bold whitespace-normal leading-snug"
              >
                {t("common.cancel")}
              </Button>
            </div>
          </div>
        )}

        {/* ================= STEP 2: SMART GROUPED PREVIEW & REVIEW ================= */}
        {step === "preview" && preview && (
          <div className="flex flex-col flex-1 min-h-0 space-y-3.5 pt-2">
            {/* Summary Metrics */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs shrink-0">
              <div className="rounded-xl bg-muted/40 border border-border/60 p-3 space-y-1">
                <div className="text-muted-foreground">{t("externalImport.statFormat")}</div>
                <div className="font-bold text-foreground flex items-center gap-1.5 flex-wrap">
                  <bdi dir="ltr">{preview.detected_format}</bdi>
                </div>
              </div>
              <div className="rounded-xl bg-muted/40 border border-border/60 p-3 space-y-1">
                <div className="text-muted-foreground">{t("externalImport.statSelected")}</div>
                <div className="font-bold text-emerald-400">
                  {t("externalImport.accountsCount", {
                    accounts: stats.selectedAccounts,
                    services: stats.selectedServices,
                  })}
                </div>
              </div>
              <div className="rounded-xl bg-muted/40 border border-border/60 p-3 space-y-1">
                <div className="text-muted-foreground">{t("externalImport.statSkipped")}</div>
                <div className="font-bold text-amber-400">
                  {t("externalImport.duplicatesCount", { count: stats.skippedDuplicates })}
                </div>
              </div>
            </div>

            {preview.skipped_unsupported > 0 && (
              <div className="rounded-xl bg-muted/30 border border-border/50 px-3.5 py-2 text-xs text-muted-foreground flex items-center gap-2 shrink-0">
                <Info className="w-4 h-4 shrink-0 text-primary" />
                <span>
                  {t("externalImport.unsupportedSkippedNotice", {
                    count: preview.skipped_unsupported,
                  })}
                </span>
              </div>
            )}

            {/* Search & Status Filters */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
              <div className="relative flex items-center flex-1 rounded-xl bg-muted/60 border border-border/60 focus-within:border-white/20 px-3 py-1 transition-colors">
                <Search className="w-4 h-4 text-muted-foreground shrink-0" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("externalImport.searchPlaceholder")}
                  className="border-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 min-h-0 h-8 py-0 bg-transparent text-xs sm:text-sm flex-1"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label={t("common.close")}
                    className="p-1 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0 text-xs">
                {(
                  [
                    { id: "all", label: t("externalImport.filterAll", { count: filterCounts.all }) },
                    { id: "new", label: t("externalImport.filterNew", { count: filterCounts.newCount }) },
                    {
                      id: "duplicates",
                      label: t("externalImport.filterDuplicates", {
                        count: filterCounts.duplicatesCount,
                      }),
                    },
                  ] as const
                ).map((pill) => {
                  const active = statusFilter === pill.id;
                  return (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setStatusFilter(pill.id)}
                      className={`h-9 px-3 rounded-xl border text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? "bg-primary text-primary-foreground border-primary shadow-sm"
                          : "bg-muted/40 hover:bg-muted/70 border-border/60 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {pill.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Quick Bulk Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              <div className="text-zinc-400 font-mono truncate max-w-full">
                <bdi dir="ltr">{preview.source_file_name}</bdi>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleToggleAll(true)}
                  className="h-8 px-2.5 rounded-lg text-xs font-bold"
                >
                  {t("externalImport.selectAll")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleToggleAll(false)}
                  className="h-8 px-2.5 rounded-lg text-xs font-bold text-muted-foreground"
                >
                  {t("externalImport.deselectAll")}
                </Button>
              </div>
            </div>

            {/* Grouped Services List (Scrollable Area filling 55-65% viewport or full expanded height) */}
            <div
              className={`flex-1 min-h-[220px] overflow-y-auto space-y-2.5 pe-1 ${
                isExpanded ? "" : "max-h-[54vh]"
              }`}
            >
              {filteredGroups.length === 0 ? (
                <div className="py-12 px-4 rounded-2xl border border-border/50 bg-muted/20 text-center space-y-2">
                  <Search className="w-7 h-7 text-muted-foreground/70 mx-auto" />
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {t("externalImport.noFilterResults")}
                  </p>
                </div>
              ) : (
                filteredGroups.map((group) => {
                  const preset = group.preset_id ? presetMap.get(group.preset_id) : undefined;
                  const groupState = getGroupCheckboxState(group, selectedIds, skipDuplicates);

                  return (
                    <div
                      key={group.group_key}
                      className="rounded-2xl border border-border/70 bg-muted/20"
                    >
                      {/* Sticky Service Group Header */}
                      <label
                        className={`sticky top-0 z-10 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-[#141417] hover:bg-[#19191d] border-b border-border/60 cursor-pointer transition-colors ${
                          group.accounts.length > 0 ? "rounded-t-[15px]" : "rounded-[15px]"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ImportCheckbox
                            checked={groupState.checked}
                            indeterminate={groupState.indeterminate}
                            onChange={() =>
                              handleGroupCheckChange(group, !groupState.allSelectableChecked)
                            }
                          />
                          <span className="text-sm font-bold text-foreground truncate leading-relaxed py-0.5">
                            {group.service_name}
                          </span>
                          <span
                            dir="ltr"
                            className="text-[11px] font-mono text-zinc-300 px-1.5 py-0.5 rounded bg-background/60 border border-border/60 shrink-0"
                          >
                            {groupState.selectedCount}/{groupState.totalCount}
                          </span>
                          {preset && !group.existing_service_id && (
                            <span className="px-2 py-0.5 rounded-md border border-border text-[11px] font-semibold text-zinc-300">
                              {t("externalImport.badgePresetMatched")}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0 text-xs">
                          {group.existing_service_id ? (
                            <span className="px-2 py-0.5 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-emerald-400 font-semibold">
                              {t("externalImport.badgeMergeExisting", {
                                name: group.existing_service_name ?? group.service_name,
                              })}
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-md border border-border/80 text-zinc-300 font-semibold">
                              {t("externalImport.badgeNewService")}
                            </span>
                          )}
                        </div>
                      </label>

                      {/* Indented Child Accounts inside Group */}
                      <div className="divide-y divide-border/40 rounded-b-[15px] overflow-hidden">
                        {group.accounts.map((acc) => {
                          const isChecked = selectedIds.has(acc.entry_id);
                          const primaryDisplay =
                            acc.raw_email || acc.raw_username || acc.label || "-";
                          const headline = acc.label || primaryDisplay;
                          const showSecondaryIdentifier = Boolean(
                            primaryDisplay && primaryDisplay !== headline
                          );
                          const technical = isTechnicalUri(acc.url);
                          const showSecondaryRow =
                            showSecondaryIdentifier || Boolean(acc.url && !technical);
                          const classifyAsEmail = Boolean(
                            acc.raw_email || (autoClassifyEmails && acc.looks_like_email)
                          );
                          const fieldTypeLabel = t(
                            classifyAsEmail
                              ? "externalImport.badgeEmail"
                              : "externalImport.badgeUsername"
                          );

                          return (
                            <label
                              key={acc.entry_id}
                              className="flex flex-wrap items-center justify-between gap-3 ps-9 pe-4 py-2 cursor-pointer hover:bg-muted/30 transition-colors"
                            >
                              <div className="flex items-center gap-3 min-w-0 flex-1">
                                <ImportCheckbox
                                  checked={isChecked}
                                  onChange={(nextChecked) => {
                                    if (nextChecked && acc.is_duplicate && skipDuplicates) {
                                      setSkipDuplicates(false);
                                    }
                                    setSelectedIds((prev) =>
                                      toggleEntrySelection(prev, acc.entry_id, nextChecked)
                                    );
                                  }}
                                />
                                <div className="min-w-0 flex-1 space-y-0.5">
                                  <div
                                    className={`text-xs sm:text-sm font-bold truncate leading-relaxed py-0.5 ${
                                      acc.is_duplicate && !isChecked
                                        ? "text-zinc-300"
                                        : "text-foreground"
                                    }`}
                                  >
                                    <bdi dir="auto">{headline}</bdi>
                                  </div>
                                  {showSecondaryRow && (
                                    <div className="text-xs text-zinc-400 flex flex-wrap items-center gap-2">
                                      {showSecondaryIdentifier && (
                                        <bdi dir="ltr" className="font-mono truncate max-w-[16rem]">
                                          {primaryDisplay}
                                        </bdi>
                                      )}
                                      {acc.url && !technical && (
                                        <bdi
                                          dir="ltr"
                                          className="truncate max-w-[18rem] text-zinc-400"
                                        >
                                          {acc.url}
                                        </bdi>
                                      )}
                                    </div>
                                  )}
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center gap-1.5 shrink-0 text-xs">
                                {acc.is_duplicate ? (
                                  <span
                                    className={`inline-flex items-center gap-2 px-2.5 py-0.5 rounded-md border font-semibold ${
                                      acc.duplicate_reason === "same_file"
                                        ? "border-amber-500/45 text-amber-300 bg-amber-500/10"
                                        : "border-sky-500/40 text-sky-300 bg-sky-500/10"
                                    }`}
                                  >
                                    <span>
                                      {t(
                                        acc.duplicate_reason === "same_file"
                                          ? "externalImport.badgeDuplicateInFile"
                                          : "externalImport.badgeDuplicateExisting"
                                      )}
                                    </span>
                                    <span
                                      className={`h-3 w-px shrink-0 ${
                                        acc.duplicate_reason === "same_file"
                                          ? "bg-amber-400/35"
                                          : "bg-sky-400/35"
                                      }`}
                                      aria-hidden="true"
                                    />
                                    <span className="text-zinc-300 font-medium">
                                      {fieldTypeLabel}
                                    </span>
                                  </span>
                                ) : (
                                  <span
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border font-semibold ${
                                      classifyAsEmail
                                        ? "border-emerald-500/40 text-emerald-400 bg-emerald-500/10"
                                        : "border-border/70 text-zinc-300"
                                    }`}
                                  >
                                    {classifyAsEmail ? (
                                      <Mail className="w-3 h-3 shrink-0" />
                                    ) : (
                                      <User className="w-3 h-3 shrink-0" />
                                    )}
                                    <span>{fieldTypeLabel}</span>
                                  </span>
                                )}

                                {acc.has_password && (
                                  <ActionTooltip label={t("externalImport.passwordIncluded")}>
                                    <span
                                      className="inline-flex items-center justify-center text-zinc-400 px-1"
                                      aria-label={t("externalImport.passwordIncluded")}
                                    >
                                      <Lock className="w-3.5 h-3.5 shrink-0" />
                                    </span>
                                  </ActionTooltip>
                                )}
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            {/* Smart Import Preferences */}
            <div className="rounded-xl bg-muted/30 border border-border/50 p-3 space-y-2 text-xs shrink-0">
              <label className="flex items-start gap-2.5 cursor-pointer text-foreground">
                <ImportCheckbox
                  checked={autoClassifyEmails}
                  onChange={setAutoClassifyEmails}
                  className="mt-0.5"
                />
                <span className="leading-relaxed">
                  {t("externalImport.autoClassifyEmailsLabel")}
                </span>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer text-foreground">
                <ImportCheckbox
                  checked={skipDuplicates}
                  onChange={(nextVal) => {
                    setSkipDuplicates(nextVal);
                    if (preview) {
                      setSelectedIds((prev) =>
                        applySkipDuplicatesToggle(prev, preview, nextVal)
                      );
                    }
                  }}
                  className="mt-0.5"
                />
                <span className="leading-relaxed">{t("externalImport.skipDuplicatesLabel")}</span>
              </label>
            </div>

            {/* Footer Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/40 shrink-0">
              <Button
                type="button"
                variant="ghost"
                disabled={isCommitting}
                onClick={handleChooseAnotherFile}
                className="min-h-11 h-auto py-2.5 px-4 rounded-xl font-bold whitespace-normal leading-snug text-muted-foreground hover:text-foreground"
              >
                {t("externalImport.backButton")}
              </Button>

              <div className="flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="outline"
                  disabled={isCommitting}
                  onClick={() => handleOpenChange(false)}
                  className="min-h-11 h-auto py-2.5 px-5 rounded-xl font-bold whitespace-normal leading-snug"
                >
                  {t("common.cancel")}
                </Button>
                <Button
                  type="button"
                  disabled={isCommitting || stats.selectedAccounts === 0}
                  onClick={handleCommit}
                  className="min-h-11 h-auto py-2.5 px-6 rounded-xl font-bold shadow-lg gap-2 whitespace-normal flex items-center justify-center leading-snug"
                >
                  {isCommitting ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin shrink-0" />
                      <span>{t("externalImport.importingButton")}</span>
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4 shrink-0" />
                      <span>
                        {t("externalImport.importButton", {
                          count: stats.selectedAccounts,
                        })}
                      </span>
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 3: SUCCESS & PLAINTEXT SECURITY WARNING ================= */}
        {step === "result" && commitResult && (
          <div className="space-y-4 pt-2">
            <div className="rounded-2xl bg-emerald-500/15 border border-emerald-500/40 p-5 flex items-start gap-3.5 text-start">
              <Check className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="text-base font-bold text-emerald-400">
                  {t("externalImport.successTitle")}
                </div>
                <p className="text-xs sm:text-sm text-foreground leading-relaxed">
                  {t("externalImport.successDetail", {
                    accounts: commitResult.added_accounts,
                    services: commitResult.added_services,
                    merged: commitResult.merged_services,
                  })}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-amber-500/10 border border-amber-500/35 p-5 flex items-start gap-3.5 text-start">
              <ShieldAlert className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-2 min-w-0 flex-1">
                <div className="text-sm sm:text-base font-bold text-amber-400">
                  {t("externalImport.securityWarningTitle")}
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed [overflow-wrap:anywhere]">
                  {t("externalImport.securityWarningDesc", {
                    file: commitResult.source_file_name,
                  })}
                </p>
                <div className="flex flex-wrap gap-2.5 pt-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleOpenSourceFolder}
                    className="min-h-11 h-auto py-2 px-4 rounded-xl font-bold gap-2 whitespace-normal leading-snug"
                  >
                    <FolderOpen className="w-4 h-4 shrink-0" />
                    <span>{t("externalImport.openSourceFolderButton")}</span>
                  </Button>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-2 border-t border-border/40">
              <Button
                type="button"
                onClick={() => handleOpenChange(false)}
                className="min-h-11 h-auto py-2.5 px-8 rounded-xl font-bold shadow-lg"
              >
                {t("externalImport.doneButton")}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
};
