import * as React from "react";
import { Tooltip as BaseTooltip } from "@base-ui/react/tooltip";

import { isApplePlatform, resolveShortcutKeyTokens } from "@/keyboard";
import { cn } from "@/lib/utils";

export const TooltipProvider = BaseTooltip.Provider;

function formatTooltipLabel(text: string): React.ReactNode {
  const markers = ["100%", "CSV / JSON", ".dat"];
  for (const marker of markers) {
    const idx = text.indexOf(marker);
    if (idx !== -1) {
      return (
        <>
          {formatTooltipLabel(text.slice(0, idx))}
          <bdi dir="ltr">{marker}</bdi>
          {formatTooltipLabel(text.slice(idx + marker.length))}
        </>
      );
    }
  }
  return text;
}

export interface ActionTooltipProps {
  label: string;
  shortcut?: readonly string[];
  side?: "top" | "bottom" | "left" | "right";
  sideOffset?: number;
  children: React.ReactElement;
}

export const ActionTooltip: React.FC<ActionTooltipProps> = ({
  label,
  shortcut,
  side = "bottom",
  sideOffset = 8,
  children,
}) => {
  const applePlatform = React.useMemo(() => isApplePlatform(), []);
  const resolvedTokens = React.useMemo(
    () => (shortcut ? resolveShortcutKeyTokens(shortcut, applePlatform) : []),
    [shortcut, applePlatform]
  );

  return (
    <BaseTooltip.Root>
      <BaseTooltip.Trigger render={children} />
      <BaseTooltip.Portal>
        <BaseTooltip.Positioner
          side={side}
          sideOffset={sideOffset}
          className="z-[100] pointer-events-none"
        >
          <BaseTooltip.Popup
            className={cn(
              "rounded-xl bg-popover border border-border/90 text-popover-foreground shadow-xl px-3 py-2 text-xs font-semibold flex items-center gap-2.5 max-w-xs select-none leading-relaxed",
              "transition-opacity duration-150 data-[starting-style]:opacity-0 data-[ending-style]:opacity-0"
            )}
          >
            <span className="text-foreground/95 leading-relaxed">
              {formatTooltipLabel(label)}
            </span>
            {resolvedTokens.length > 0 && (
              <bdi dir="ltr" className="inline-flex items-center gap-1 shrink-0">
                {resolvedTokens.map((tok, idx) => (
                  <React.Fragment key={idx}>
                    {idx > 0 && (
                      <span className="text-[10px] font-semibold text-muted-foreground">
                        +
                      </span>
                    )}
                    <kbd className="inline-flex items-center justify-center min-w-[22px] h-5 px-1.5 rounded-md bg-muted border border-border/80 font-mono text-[11px] font-bold text-foreground shadow-sm">
                      {tok}
                    </kbd>
                  </React.Fragment>
                ))}
              </bdi>
            )}
          </BaseTooltip.Popup>
        </BaseTooltip.Positioner>
      </BaseTooltip.Portal>
    </BaseTooltip.Root>
  );
};
