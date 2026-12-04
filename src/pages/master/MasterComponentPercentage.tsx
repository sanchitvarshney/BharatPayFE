import {
  fetchMasterComponentPercentageAsync,
  insertComponentPercentageAsync,
} from "@/features/master/componentPercentage/componentPercentageSlice";
import {
  ComponentPercentageDeviceType,
  MasterComponentPercentageItem,
} from "@/features/master/componentPercentage/componentPercentageType";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import SegmentedToggle from "@/components/reusable/SegmentedToggle";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { showToast } from "@/utils/toasterContext";
import {
  CellClassParams,
  ColDef,
  ICellRendererParams,
  IRowNode,
  ModelUpdatedEvent,
  ValueSetterParams,
} from "@ag-grid-community/core";
import { AgGridReact } from "@ag-grid-community/react";
import { LoadingButton } from "@mui/lab";
import { Button, IconButton, InputAdornment, TextField, Tooltip, Typography } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import EditOutlinedIcon from "@mui/icons-material/EditOutlined";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import SaveOutlinedIcon from "@mui/icons-material/SaveOutlined";
import PercentIcon from "@mui/icons-material/Percent";
import UndoIcon from "@mui/icons-material/Undo";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { leftAlignedColumn } from "@/utils/agGridAlignUtils";

const deviceTypeOptions: { label: string; value: ComponentPercentageDeviceType }[] = [
  { label: "Soundbox", value: "soundbox" },
  { label: "Swipe Machine", value: "swipeMachine" },
];

type ViewFilter = "all" | "changed" | "unset";

const normalizePercentageValue = (value: number | string | null | undefined) => {
  if (value === null || value === undefined || value === "" || value === "--") {
    return 0;
  }
  const numericValue = Number(value);
  return Number.isNaN(numericValue) ? 0 : numericValue;
};

const normalizeComponentRows = (components: MasterComponentPercentageItem[]) =>
  components.map((item, index) => ({
    ...item,
    percentage: normalizePercentageValue(item.percentage),
    rowId: `${item.component_id}-${index}`,
  }));

type GridContext = {
  originalPercentagesRef: React.MutableRefObject<Map<string, number>>;
  revertRow: (rowId: string) => void;
};

const PercentageCellRenderer: React.FC<ICellRendererParams<MasterComponentPercentageItem, any, GridContext>> = ({ value, data, context }) => {
  const numeric = Number(value);
  const original = context.originalPercentagesRef.current.get(data?.rowId ?? "");
  const changed = original !== undefined && numeric !== original;
  const width = Math.max(0, Math.min(100, Number.isNaN(numeric) ? 0 : numeric));

  return (
    <div className="flex h-full w-full items-center gap-[10px]">
      <div className="flex-1 min-w-0 flex flex-col justify-center gap-[3px]">
        <div className="flex items-baseline gap-[6px] leading-none">
          <span className={`font-semibold ${numeric ? "text-slate-700" : "text-slate-400"}`}>{Number.isNaN(numeric) ? "-" : `${numeric}%`}</span>
          {changed && <span className="text-[11px] text-amber-700 line-through">{original}%</span>}
        </div>
        <div className="h-[4px] w-full rounded-full bg-slate-100 overflow-hidden">
          <div className={`h-full rounded-full ${changed ? "bg-amber-500" : "bg-cyan-600"}`} style={{ width: `${width}%` }} />
        </div>
      </div>
      {changed ? (
        <Tooltip title="Undo change">
          <IconButton
            size="small"
            onClick={(e) => {
              e.stopPropagation();
              context.revertRow(data?.rowId ?? "");
            }}
          >
            <UndoIcon sx={{ fontSize: 16, color: "#b45309" }} />
          </IconButton>
        </Tooltip>
      ) : (
        <EditOutlinedIcon sx={{ fontSize: 16, color: "#94a3b8" }} />
      )}
    </div>
  );
};

const MasterComponentPercentage: React.FC = () => {
  const dispatch = useAppDispatch();
  const gridRef = useRef<AgGridReact<MasterComponentPercentageItem>>(null);
  const { components, fetchLoading, insertLoading } = useAppSelector((state) => state.componentPercentage);
  const [rows, setRows] = useState<MasterComponentPercentageItem[]>([]);
  const [deviceType, setDeviceType] = useState<ComponentPercentageDeviceType>("soundbox");
  const [searchText, setSearchText] = useState("");
  const [viewFilter, setViewFilter] = useState<ViewFilter>("all");
  const [displayedCount, setDisplayedCount] = useState(0);
  const normalizedSearch = searchText.trim().toLowerCase();

  // Saved percentages keyed by rowId, used to highlight and count unsaved edits.
  const originalPercentages = useMemo(
    () => new Map(normalizeComponentRows(components ?? []).map((row) => [row.rowId, row.percentage])),
    [components],
  );
  const originalPercentagesRef = useRef(originalPercentages);
  originalPercentagesRef.current = originalPercentages;

  const isChanged = (row?: MasterComponentPercentageItem) =>
    !!row && Number(row.percentage) !== originalPercentagesRef.current.get(row.rowId ?? "");

  const changedCount = useMemo(
    () => rows.filter((row) => Number(row.percentage) !== originalPercentages.get(row.rowId ?? "")).length,
    [rows, originalPercentages],
  );
  const unsetCount = useMemo(() => rows.filter((row) => !Number(row.percentage)).length, [rows]);
  const filtersActive = normalizedSearch.length > 0 || viewFilter !== "all";

  const isExternalFilterPresent = useCallback(() => filtersActive, [filtersActive]);
  const doesExternalFilterPass = useCallback(
    (node: IRowNode<MasterComponentPercentageItem>) => {
      if (viewFilter === "changed" && !isChanged(node.data)) return false;
      if (viewFilter === "unset" && Number(node.data?.percentage)) return false;
      if (!normalizedSearch) return true;
      return [node.data?.component, node.data?.component_name].some((value) =>
        String(value ?? "").toLowerCase().includes(normalizedSearch),
      );
    },
    [normalizedSearch, viewFilter],
  );

  useEffect(() => {
    gridRef.current?.api?.onFilterChanged();
  }, [normalizedSearch, viewFilter]);

  useEffect(() => {
    dispatch(fetchMasterComponentPercentageAsync({ deviceType }));
  }, [dispatch, deviceType]);

  useEffect(() => {
    if (components) {
      setRows(normalizeComponentRows(components));
    }
  }, [components]);

  // Warn before leaving the page with unsaved edits.
  useEffect(() => {
    if (!changedCount) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [changedCount]);

  const percentageValueSetter = (params: ValueSetterParams<MasterComponentPercentageItem>) => {
    const raw = params.newValue;
    if (raw === null || raw === undefined || raw === "") {
      params.data.percentage = 0;
      return true;
    }
    const numeric = Number(raw);
    if (Number.isNaN(numeric) || numeric < 0 || numeric > 100) {
      showToast("Percentage must be between 0 and 100", "error");
      return false;
    }
    params.data.percentage = Math.round(numeric * 100) / 100;
    return true;
  };

  const columnDefs = useMemo<ColDef<MasterComponentPercentageItem>[]>(
    () => [
      {
        headerName: "#",
        maxWidth: 70,
        valueGetter: (params) => (params.node?.rowIndex ?? 0) + 1,
        ...leftAlignedColumn,
      },
      {
        headerName: "Part Code",
        field: "component",
        flex: 1,
        minWidth: 130,
        cellClass: "font-[500]",
        ...leftAlignedColumn,
      },
      {
        headerName: "Component",
        field: "component_name",
        flex: 2,
        minWidth: 220,
        wrapText: true,
        autoHeight: true,
        ...leftAlignedColumn,
      },
      {
        headerName: "Percentage",
        field: "percentage",
        editable: true,
        singleClickEdit: true,
        cellEditor: "agNumberCellEditor",
        cellEditorParams: { min: 0, max: 100, precision: 2 },
        valueSetter: percentageValueSetter,
        cellRenderer: PercentageCellRenderer,
        ...leftAlignedColumn,
        width: 220,
        cellClassRules: {
          "percentage-cell-changed": (params: CellClassParams<MasterComponentPercentageItem>) =>
            Number(params.value) !== originalPercentagesRef.current.get(params.data?.rowId ?? ""),
        },
      },
    ],
    [],
  );

  const defaultColDef = useMemo<ColDef>(
    () => ({
      filter: false,
      sortable: false,
      suppressHeaderMenuButton: true,
    }),
    [],
  );

  const syncRowsFromGrid = () => {
    const nextRows: MasterComponentPercentageItem[] = [];
    gridRef.current?.api.forEachNode((node) => {
      if (node.data) nextRows.push(node.data);
    });
    setRows(nextRows);
  };

  const revertRow = useCallback((rowId: string) => {
    const node = gridRef.current?.api.getRowNode(rowId);
    const original = originalPercentagesRef.current.get(rowId);
    if (node && original !== undefined) node.setDataValue("percentage", original);
  }, []);

  const gridContext = useMemo<GridContext>(() => ({ originalPercentagesRef, revertRow }), [revertRow]);

  const handleModelUpdated = (event: ModelUpdatedEvent<MasterComponentPercentageItem>) => {
    setDisplayedCount(event.api.getDisplayedRowCount());
  };

  const handleReset = () => {
    if (changedCount && !window.confirm(`Discard ${changedCount} unsaved change${changedCount > 1 ? "s" : ""}?`)) return;
    setRows(normalizeComponentRows(components ?? []));
    setViewFilter("all");
  };

  const handleDeviceTypeChange = (nextDeviceType: ComponentPercentageDeviceType) => {
    if (nextDeviceType === deviceType) return;
    if (changedCount && !window.confirm("You have unsaved changes. Discard them and switch device type?")) {
      return;
    }
    setSearchText("");
    setViewFilter("all");
    setDeviceType(nextDeviceType);
  };

  const handleSubmit = () => {
    gridRef.current?.api.stopEditing();

    const currentRows: MasterComponentPercentageItem[] = [];
    gridRef.current?.api.forEachNode((node) => {
      if (node.data) currentRows.push(node.data);
    });

    if (!currentRows.length) {
      showToast("No components available to submit", "error");
      return;
    }

    const componentCodes: string[] = [];
    const percentages: number[] = [];

    for (const row of currentRows) {
      const percentageValue = Number(row.percentage);
      if (!row.component || row.percentage === "" || row.percentage === null || Number.isNaN(percentageValue)) {
        showToast("Please enter a valid percentage for all components", "error");
        return;
      }
      componentCodes.push(row.component);
      percentages.push(percentageValue);
    }

    dispatch(
      insertComponentPercentageAsync({
        component: componentCodes,
        percentage: percentages,
        deviceType,
      }),
    ).then((res: any) => {
      if (res.payload?.data?.success) {
        showToast(res.payload.data.message, "success");
        setViewFilter("all");
        dispatch(fetchMasterComponentPercentageAsync({ deviceType }));
      }
    });
  };

  // Ctrl/Cmd + S saves.
  const submitRef = useRef(handleSubmit);
  submitRef.current = handleSubmit;
  const canSave = !!changedCount && !insertLoading && !fetchLoading;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (canSave) submitRef.current();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canSave]);

  const viewOptions = [
    { value: "all", label: `All (${rows.length})`, minWidth: 80 },
    { value: "changed", label: `Changed (${changedCount})`, minWidth: 100 },
    { value: "unset", label: `Not set (${unsetCount})`, minWidth: 100 },
  ];

  return (
    <div className="h-full bg-white flex flex-col">
      <style>{`.percentage-cell-changed { background-color: #fffbeb; box-shadow: inset 3px 0 0 #f59e0b; }`}</style>

      {/* Header */}
      <div className="px-[20px] h-[64px] shrink-0 border-b border-neutral-200 bg-neutral-50 flex items-center justify-between gap-[12px]">
        <div className="flex items-center gap-[12px]">
          <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
            <PercentIcon fontSize="small" />
          </div>
          <div>
            <Typography component="h1" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
              Component Percentage
            </Typography>
            <Typography fontSize={12} className="text-slate-500">
              Set the percentage for each component per device type
            </Typography>
          </div>
        </div>
        <SegmentedToggle
          value={deviceType}
          options={deviceTypeOptions.map((o) => ({ value: o.value, label: o.label, minWidth: 120 }))}
          onChange={(v) => handleDeviceTypeChange(v as ComponentPercentageDeviceType)}
        />
      </div>

      {/* Toolbar */}
      <div className="px-[20px] py-[10px] shrink-0 border-b border-neutral-200 flex items-center justify-between gap-[12px] flex-wrap">
        <div className="flex items-center gap-[12px] flex-wrap">
          <SegmentedToggle value={viewFilter} options={viewOptions} onChange={(v) => setViewFilter(v as ViewFilter)} />
          {filtersActive && (
            <span className="text-[12px] text-slate-500">
              Showing {displayedCount} of {rows.length}
            </span>
          )}
        </div>

        <TextField
          size="small"
          placeholder="Search part code or component name"
          value={searchText}
          onChange={(event) => setSearchText(event.target.value)}
          disabled={!rows.length}
          sx={{ width: 320 }}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
              endAdornment: searchText ? (
                <InputAdornment position="end">
                  <IconButton size="small" edge="end" aria-label="Clear search" onClick={() => setSearchText("")}>
                    <CloseIcon fontSize="small" />
                  </IconButton>
                </InputAdornment>
              ) : undefined,
            },
          }}
        />
      </div>

      <div className="ag-theme-quartz flex-1 min-h-0 overflow-hidden">
        <AgGridReact
          ref={gridRef}
          rowData={rows}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          context={gridContext}
          getRowId={(params) => params.data.rowId ?? `${params.data.component_id}-${params.data.component}`}
          loading={fetchLoading}
          loadingOverlayComponent={CustomLoadingOverlay}
          overlayNoRowsTemplate={OverlayNoRowsTemplate}
          pagination={false}
          rowHeight={48}
          stopEditingWhenCellsLoseFocus
          enterNavigatesVerticallyAfterEdit
          enableCellTextSelection
          isExternalFilterPresent={isExternalFilterPresent}
          doesExternalFilterPass={doesExternalFilterPass}
          onModelUpdated={handleModelUpdated}
          onCellValueChanged={syncRowsFromGrid}
        />
      </div>

      {/* Footer */}
      <div className="h-[60px] shrink-0 border-t border-neutral-200 bg-neutral-50 px-[20px] flex items-center justify-between gap-[12px]">
        <span className="text-[13px] text-slate-500">
          {changedCount ? (
            <span className="text-amber-700 font-medium">
              {changedCount} unsaved change{changedCount > 1 ? "s" : ""}
            </span>
          ) : (
            <>
              Click a percentage to edit · <kbd className="px-[5px] py-[1px] rounded border border-slate-300 bg-white text-[11px]">Enter</kbd> moves to the next row ·{" "}
              <kbd className="px-[5px] py-[1px] rounded border border-slate-300 bg-white text-[11px]">Ctrl+S</kbd> saves
            </>
          )}
        </span>
        <div className="flex items-center gap-[10px]">
          <Button variant="outlined" color="inherit" startIcon={<RestartAltIcon />} onClick={handleReset} disabled={!changedCount || insertLoading}>
            Discard
          </Button>
          <LoadingButton loading={insertLoading} loadingPosition="start" variant="contained" disableElevation startIcon={<SaveOutlinedIcon />} onClick={handleSubmit} disabled={!canSave}>
            Save{changedCount ? ` (${changedCount})` : ""}
          </LoadingButton>
        </div>
      </div>
    </div>
  );
};

export default MasterComponentPercentage;
