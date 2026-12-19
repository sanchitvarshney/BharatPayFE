import React from "react";
import { ICellRendererParams } from "@ag-grid-community/core";
import { Chip } from "@mui/material";

/** Text of a cell that may be a plain value or a `{ comp_name, comp_key }` object. */
export const extractCellText = (value: unknown): string => {
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return String(
      obj.comp_name ?? obj.name ?? obj.label ?? obj.text ?? obj.value ?? "",
    ).trim();
  }
  return String(value ?? "").trim();
};

/** Key of a cell that may be a plain value or a `{ comp_name, comp_key }` object. */
export const extractCellKey = (value: unknown): string => {
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return String(
      obj.comp_key ?? obj.component_key ?? obj.key ?? obj.id ?? "",
    ).trim();
  }
  return String(value ?? "").trim();
};

export type StatusTone = "success" | "warning" | "danger" | "neutral";

export const TONE_ORDER: StatusTone[] = ["danger", "warning", "success", "neutral"];

export const STATUS_TONE_SX: Record<StatusTone, Record<string, string>> = {
  success: {
    color: "#047857",
    backgroundColor: "#ecfdf5",
    borderColor: "#a7f3d0",
  },
  warning: {
    color: "#b45309",
    backgroundColor: "#fffbeb",
    borderColor: "#fde68a",
  },
  danger: {
    color: "#b91c1c",
    backgroundColor: "#fef2f2",
    borderColor: "#fecaca",
  },
  neutral: {
    color: "#475569",
    backgroundColor: "#f8fafc",
    borderColor: "#e2e8f0",
  },
};

export const getStatusTone = (value: string): StatusTone => {
  const normalized = value.trim().toLowerCase();

  if (
    [
      "ok",
      "available",
      "sufficient",
      "success",
      "in stock",
      "instock",
      "enough",
    ].includes(normalized)
  ) {
    return "success";
  }
  if (
    [
      "low",
      "low stock",
      "warning",
      "partial",
      "moderate",
      "reorder",
    ].includes(normalized)
  ) {
    return "warning";
  }
  if (
    [
      "short",
      "shortage",
      "purchase",
      "required",
      "error",
      "critical",
      "out of stock",
    ].includes(normalized)
  ) {
    return "danger";
  }
  return "neutral";
};

export const ReportStatusCellRenderer: React.FC<ICellRendererParams> = ({
  value,
}) => {
  if (value === null || value === undefined || value === "") {
    return <span className="text-slate-400">-</span>;
  }

  const label = String(value);
  const tone = getStatusTone(label);

  return (
    <span className="flex h-full items-center py-[2px]">
      <Chip
        label={label}
        size="small"
        variant="outlined"
        sx={{
          height: "auto",
          minHeight: 22,
          maxWidth: "100%",
          fontSize: 12,
          fontWeight: 600,
          lineHeight: "16px",
          borderRadius: "11px",
          border: "1px solid",
          textTransform: "capitalize",
          "& .MuiChip-label": {
            pl: 0.75,
            pr: 1,
            py: "3px",
            whiteSpace: "normal",
            overflowWrap: "anywhere",
          },
          "& .MuiChip-icon": { mr: 0 },
          ...STATUS_TONE_SX[tone],
        }}
      />
    </span>
  );
};
