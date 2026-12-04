import React, { useCallback, useEffect, useState } from "react";
import { PanelLeftClose, PanelLeftOpen, SlidersHorizontal } from "lucide-react";
import { CircularProgress } from "@mui/material";
import { cn } from "@/lib/utils";



export type ReportRailAction = {
  label: string;
  icon: React.ReactNode;
  onClick: () => void;
  disabled?: boolean;
  loading?: boolean;
};

type Props = {
  code: string;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  railActions?: ReportRailAction[];
  widthClassName?: string;
};

const COLLAPSE_KEY = "report.filterPanelCollapsed";

const readCollapsed = () => {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === "1";
  } catch {
    return false;
  }
};

const RailButton: React.FC<{
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}> = ({ label, onClick, disabled, children }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    title={label}
    aria-label={label}
    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-600 disabled:pointer-events-none disabled:opacity-40"
  >
    {children}
  </button>
);

const ReportSidePanel: React.FC<Props> = ({
  code,
  title,
  subtitle,
  children,
  footer,
  railActions = [],
  widthClassName = "w-[360px]",
}) => {
  const [collapsed, setCollapsed] = useState(readCollapsed);

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
    } catch {
      /* storage unavailable */
    }
  }, [collapsed]);

  const toggle = useCallback(() => setCollapsed((c) => !c), []);

  return (
    <aside
      aria-label={`${title} filters`}
      className={cn(
        "relative h-full shrink-0 overflow-hidden border-r border-neutral-200 bg-white transition-[width] duration-200 ease-out",
        collapsed ? "w-14" : widthClassName,
      )}
    >
      {collapsed ? (
        <div className="flex h-full flex-col items-center gap-1 py-3">
          <RailButton label="Expand filters panel" onClick={toggle}>
            <PanelLeftOpen className="h-[18px] w-[18px]" />
          </RailButton>
          <div
            title={title}
            className="my-1 flex h-[32px] w-[32px] items-center justify-center rounded-md bg-cyan-100 text-[11px] font-bold text-cyan-700"
          >
            {code}
          </div>
          <span className="my-1 h-px w-6 bg-slate-200" />
          <RailButton label="Edit filters" onClick={toggle}>
            <SlidersHorizontal className="h-[18px] w-[18px]" />
          </RailButton>
          {railActions.map((action) => (
            <RailButton
              key={action.label}
              label={action.label}
              onClick={action.onClick}
              disabled={action.disabled || action.loading}
            >
              {action.loading ? <CircularProgress size={16} /> : action.icon}
            </RailButton>
          ))}
          <span className="mt-4 rotate-180 text-xs font-medium text-slate-500 [writing-mode:vertical-rl]">
            Filters
          </span>
        </div>
      ) : (
        <div className={cn("flex h-full flex-col", widthClassName)}>
          <div className="flex h-[64px] shrink-0 items-center gap-[12px] border-b border-neutral-200 bg-neutral-50 pl-[20px] pr-[10px]">
            <div className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-md bg-cyan-100 text-[13px] font-bold text-cyan-700">
              {code}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[16px] font-semibold leading-tight text-slate-700">{title}</p>
              {subtitle && <p className="truncate text-[12px] text-slate-500">{subtitle}</p>}
            </div>
            <RailButton label="Collapse filters panel" onClick={toggle}>
              <PanelLeftClose className="h-[18px] w-[18px]" />
            </RailButton>
          </div>

          <div className="flex flex-1 flex-col gap-[18px] overflow-y-auto px-[20px] py-[20px]">{children}</div>

          {footer && (
            <div className="flex h-[60px] shrink-0 items-center justify-between gap-[10px] border-t border-neutral-200 bg-neutral-50 px-[20px]">
              {footer}
            </div>
          )}
        </div>
      )}
    </aside>
  );
};

/** Uppercase label + field wrapper used inside the panel. */
export const ReportField: React.FC<{
  label: string;
  required?: boolean;
  hint?: React.ReactNode;
  children: React.ReactNode;
}> = ({ label, required, hint, children }) => (
  <div className="flex flex-col gap-[6px]">
    <label className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
    {children}
    {hint && <span className="text-[12px] text-slate-500">{hint}</span>}
  </div>
);

export default ReportSidePanel;
