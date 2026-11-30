import SelectSku, { DeviceType } from "@/components/reusable/SelectSku";
import { fetchComponentPercentageReportAsync } from "@/features/master/componentPercentage/componentPercentageSlice";
import { getComponentPoDetails } from "@/features/procurement/poSlices";
import { ComponentPoDetailsResponse } from "@/features/procurement/poTypes";
import CreatePOFromComponentsDrawer from "@/components/Drawers/procurement/CreatePOFromComponentsDrawer";
import {
  ComponentPercentageDeviceType,
  ComponentPercentageReportHeader,
  ComponentPercentageReportHeaderType,
  ComponentPercentageReportItem,
} from "@/features/master/componentPercentage/componentPercentageType";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { showToast } from "@/utils/toasterContext";
import {
  ColDef,
  ICellRendererParams,
  IRowNode,
  SelectionChangedEvent,
} from "@ag-grid-community/core";
import { AgGridReact } from "@ag-grid-community/react";
import { LoadingButton } from "@mui/lab";
import {
  Button,
  Chip,
  IconButton,
  InputAdornment,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import SegmentedToggle from "@/components/reusable/SegmentedToggle";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const deviceTypeOptions: {
  label: string;
  value: ComponentPercentageDeviceType;
}[] = [
  { label: "Soundbox", value: "soundbox" },
  { label: "Swipe Machine", value: "swipeMachine" },
];

const extractCellText = (value: unknown): string => {
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return String(
      obj.comp_name ?? obj.name ?? obj.label ?? obj.text ?? obj.value ?? "",
    ).trim();
  }
  return String(value ?? "").trim();
};

const extractCellKey = (value: unknown): string => {
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    return String(
      obj.comp_key ?? obj.component_key ?? obj.key ?? obj.id ?? "",
    ).trim();
  }
  return String(value ?? "").trim();
};

const formatReportValue = (
  value: unknown,
  type: ComponentPercentageReportHeaderType,
) => {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  if (typeof value === "object") {
    return extractCellText(value) || "-";
  }

  if (type === "percent") {
    return `${value}%`;
  }

  if (type === "number") {
    const numericValue = Number(value);
    return Number.isNaN(numericValue)
      ? String(value)
      : numericValue.toLocaleString();
  }

  return String(value);
};

type StatusTone = "success" | "warning" | "danger" | "neutral";

const STATUS_TONE_SX: Record<StatusTone, Record<string, string>> = {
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

const getStatusTone = (value: string): StatusTone => {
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
    ["low", "warning", "partial", "moderate", "reorder"].includes(normalized)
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

const ReportStatusCellRenderer: React.FC<
  ICellRendererParams<ComponentPercentageReportItem>
> = ({ value }) => {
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

const COLUMN_WIDTHS: Record<string, number> = {
  sr_no: 80,
  component: 220,
};
const DEFAULT_COLUMN_WIDTH = 100;

// Text columns stay left aligned; everything else (numbers) aligns right.
const LEFT_ALIGNED_KEYS = new Set(["sr_no", "status", "component", "part_code"]);

const buildReportColumnDefs = (
  headers: ComponentPercentageReportHeader[],
): ColDef<ComponentPercentageReportItem>[] =>
  headers.map((header) => {
    const columnWidth = COLUMN_WIDTHS[header.key] ?? DEFAULT_COLUMN_WIDTH;
    const isLeftAligned = LEFT_ALIGNED_KEYS.has(header.key);
    const column: ColDef<ComponentPercentageReportItem> = {
      headerName: header.label,
      colId: header.key,
      width: columnWidth,
      maxWidth: columnWidth,
      wrapText: true,
      autoHeight: true,
      headerClass: [
        "[&_.ag-header-cell-text]:text-[11px]",
        "[&_.ag-header-cell-text]:font-bold",
        ...(isLeftAligned ? [] : ["ag-right-aligned-header"]),
      ],
      cellStyle: {
        lineHeight: "20px",
        paddingTop: 8,
        paddingBottom: 8,
        fontSize: 12,
        textAlign: isLeftAligned ? "left" : "right",
      },
      pinned:
        header.key === "status" || header.key === "sr_no" ? "left" : undefined,
    };

    if (header.type === "string" || header.type === "badge") {
      column.valueGetter = (params) =>
        extractCellText(params.data?.[header.key]);
    } else {
      column.field = header.key;
      column.valueFormatter = (params) =>
        formatReportValue(params.value, header.type);
    }

    if (header.type === "badge") {
      column.cellRenderer = ReportStatusCellRenderer;
    }

    return column;
  });

// The search box only matches part code and component name columns.
const SEARCHABLE_COLUMN_PATTERN =
  /^(component|part[\s_-]*(code|no|number)?|comp(onent)?[\s_-]*name)$/i;

const getSearchableKeys = (
  headers: ComponentPercentageReportHeader[],
): string[] =>
  headers
    .filter(
      (header) =>
        SEARCHABLE_COLUMN_PATTERN.test(header.key) ||
        SEARCHABLE_COLUMN_PATTERN.test(header.label.trim()),
    )
    .map((header) => header.key);

const getComponentKey = (row: ComponentPercentageReportItem): string =>
  extractCellKey(
    row.component ??
      row.component_key ??
      row.componentKey ??
      row.component_id ??
      row.componentId ??
      row.id ??
      "",
  );

type GeneratedParams = {
  deviceType: ComponentPercentageDeviceType;
  skuId: string;
  skuText: string;
  totalDevice: number;
};

const TONE_ORDER: StatusTone[] = ["danger", "warning", "success", "neutral"];

const MasterComponentPercentageReport: React.FC = () => {
  const dispatch = useAppDispatch();
  const { reportData, reportHeaders, reportLoading } = useAppSelector(
    (state) => state.componentPercentage,
  );
  const { componentPoDetailsLoading } = useAppSelector((state) => state.po);
  const [totalDevice, setTotalDevice] = useState<string>("");
  const [totalDeviceTouched, setTotalDeviceTouched] = useState(false);
  const [deviceType, setDeviceType] =
    useState<ComponentPercentageDeviceType>("soundbox");
  const [sku, setSku] = useState<DeviceType | null>(null);
  const [selectedRows, setSelectedRows] = useState<
    ComponentPercentageReportItem[]
  >([]);
  const gridRef = useRef<AgGridReact<ComponentPercentageReportItem>>(null);
  const [poDrawerOpen, setPoDrawerOpen] = useState(false);
  const [poDetails, setPoDetails] = useState<
    ComponentPoDetailsResponse["data"] | null
  >(null);
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [displayedCount, setDisplayedCount] = useState(0);
  const [generated, setGenerated] = useState<GeneratedParams | null>(null);

  const totalDeviceValue = Number(totalDevice);
  const totalDeviceError =
    totalDevice !== "" &&
    (Number.isNaN(totalDeviceValue) ||
      totalDeviceValue < 1 ||
      !Number.isInteger(totalDeviceValue))
      ? "Enter a whole number ≥ 1"
      : "";
  const canGenerate = !!sku?.id && !!totalDevice && !totalDeviceError;

  const isStale =
    !!generated &&
    (generated.deviceType !== deviceType ||
      generated.skuId !== (sku?.id ?? "") ||
      generated.totalDevice !== totalDeviceValue);

  const searchableKeys = useMemo(
    () => getSearchableKeys(reportHeaders ?? []),
    [reportHeaders],
  );
  const statusKey = useMemo(
    () => (reportHeaders ?? []).find((h) => h.type === "badge")?.key ?? "",
    [reportHeaders],
  );
  const normalizedSearch = searchText.trim().toLowerCase();

  const rowStatus = useCallback(
    (row?: ComponentPercentageReportItem) =>
      statusKey ? extractCellText(row?.[statusKey]) : "",
    [statusKey],
  );

  // Count rows per status label, most urgent first.
  const statusSummary = useMemo(() => {
    if (!statusKey || !reportData?.length) return [];
    const counts = new Map<string, number>();
    reportData.forEach((row) => {
      const label = rowStatus(row);
      if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count, tone: getStatusTone(label) }))
      .sort(
        (a, b) => TONE_ORDER.indexOf(a.tone) - TONE_ORDER.indexOf(b.tone),
      );
  }, [reportData, statusKey, rowStatus]);

  const dangerCount = statusSummary
    .filter((s) => s.tone === "danger")
    .reduce((sum, s) => sum + s.count, 0);

  const filtersActive = normalizedSearch.length > 0 || !!statusFilter;

  const isExternalFilterPresent = useCallback(
    () => filtersActive,
    [filtersActive],
  );

  const doesExternalFilterPass = useCallback(
    (node: IRowNode<ComponentPercentageReportItem>) => {
      if (statusFilter && rowStatus(node.data) !== statusFilter) return false;
      if (!normalizedSearch) return true;
      return searchableKeys.some((key) =>
        extractCellText(node.data?.[key])
          .toLowerCase()
          .includes(normalizedSearch),
      );
    },
    [searchableKeys, normalizedSearch, statusFilter, rowStatus],
  );

  useEffect(() => {
    gridRef.current?.api?.onFilterChanged();
  }, [normalizedSearch, searchableKeys, statusFilter]);

  const updateDisplayedCount = useCallback(() => {
    setDisplayedCount(gridRef.current?.api?.getDisplayedRowCount() ?? 0);
  }, []);

  const columnDefs = useMemo<ColDef<ComponentPercentageReportItem>[]>(
    () => [
      {
        headerName: "",
        colId: "__select",
        width: 60,
        maxWidth: 60,
        pinned: "left",
        checkboxSelection: true,
        headerCheckboxSelection: true,
        headerCheckboxSelectionFilteredOnly: true,
        filter: false,
        sortable: false,
        resizable: false,
        lockPosition: true,
        suppressMovable: true,
        cellStyle: {
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        },
      },
      ...buildReportColumnDefs(reportHeaders ?? []),
    ],
    [reportHeaders],
  );

  const handleSelectionChanged = (
    event: SelectionChangedEvent<ComponentPercentageReportItem>,
  ) => {
    setSelectedRows(event.api.getSelectedRows());
  };

  const selectShortages = () => {
    const api = gridRef.current?.api;
    if (!api) return;
    api.forEachNodeAfterFilter((node) => {
      if (getStatusTone(rowStatus(node.data)) === "danger") {
        node.setSelected(true);
      }
    });
  };

  const handlePoCreated = useCallback(() => {
    gridRef.current?.api?.deselectAll();
    setSelectedRows([]);
    setPoDetails(null);
  }, []);

  const handleCreatePO = () => {
    const components = Array.from(
      new Set(selectedRows.map(getComponentKey).filter(Boolean)),
    );

    if (!components.length) {
      showToast("Select at least one component to create a PO", "error");
      return;
    }

    dispatch(getComponentPoDetails({ components })).then((res: any) => {
      const response = res.payload?.data;
      if (response?.success && response.data) {
        setPoDetails(response.data);
        setPoDrawerOpen(true);
      } else if (response?.message) {
        showToast(response.message, "error");
      }
    });
  };

  const handleExport = () => {
    if (!generated) return;
    gridRef.current?.api?.exportDataAsExcel({
      sheetName: "Component Report",
      fileName: `Component_Report_${generated.skuText}_${generated.totalDevice}.xlsx`.replace(
        /[\\/:*?"<>|\s]+/g,
        "_",
      ),
      columnKeys: (reportHeaders ?? []).map((h) => h.key),
      onlySelected: selectedRows.length > 0,
    });
  };

  const defaultColDef = useMemo<ColDef>(() => {
    return {
      filter: false,
      sortable: true,
      resizable: true,
      suppressHeaderMenuButton: true,
      wrapHeaderText: true,
      autoHeaderHeight: true,
    };
  }, []);

  const handleGenerate = () => {
    setTotalDeviceTouched(true);

    if (!sku?.id) {
      showToast("Please select a SKU", "error");
      return;
    }
    if (!totalDevice || totalDeviceError) {
      showToast("Please enter a valid total device value", "error");
      return;
    }

    const params: GeneratedParams = {
      deviceType,
      skuId: sku.id,
      skuText: sku.text,
      totalDevice: totalDeviceValue,
    };

    dispatch(
      fetchComponentPercentageReportAsync({
        totalDevice: totalDeviceValue,
        deviceType,
        sku: sku.id,
      }),
    ).then((res: any) => {
      const response = res.payload?.data;
      if (response?.success) {
        setGenerated(params);
        setStatusFilter("");
        setSearchText("");
        setSelectedRows([]);
        if (response.message) {
          showToast(
            response.message,
            response.data?.length ? "success" : "info",
          );
        }
      }
    });
  };

  const totalRows = reportData?.length ?? 0;
  const deviceLabel = (value: ComponentPercentageDeviceType) =>
    deviceTypeOptions.find((o) => o.value === value)?.label ?? value;

  return (
    <div className="h-full bg-slate-50 flex flex-col">
      {/* Header + parameters */}
      <div className="bg-white border-b border-neutral-200 shrink-0">
        <div className="px-[20px] h-[64px] flex items-center justify-between gap-[12px] border-b border-neutral-100">
          <div className="flex items-center gap-[12px]">
            <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <AssessmentOutlinedIcon fontSize="small" />
            </div>
            <div>
              <Typography
                component="h1"
                fontSize={17}
                fontWeight={600}
                className="text-slate-700 leading-tight"
              >
                Component Percentage Report
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                Estimate component requirements for a production quantity
              </Typography>
            </div>
          </div>
          <SegmentedToggle
            value={deviceType}
            options={deviceTypeOptions.map((o) => ({
              value: o.value,
              label: o.label,
              minWidth: 120,
            }))}
            onChange={(v) => {
              if (v === deviceType) return;
              setDeviceType(v as ComponentPercentageDeviceType);
              setSku(null);
            }}
          />
        </div>

        <div className="px-[20px] pt-[14px] pb-[6px] flex items-start gap-[12px] flex-wrap">
          <SelectSku
            varient="outlined"
            size="small"
            label="SKU *"
            width="300px"
            value={sku}
            quaryValue={deviceType}
            onChange={setSku}
          />
          <TextField
            type="number"
            size="small"
            label="Total Devices"
            required
            value={totalDevice}
            onChange={(event) => setTotalDevice(event.target.value)}
            onBlur={() => setTotalDeviceTouched(true)}
            onKeyDown={(event) => {
              if (event.key === "Enter") handleGenerate();
            }}
            error={totalDeviceTouched && !!totalDeviceError}
          
            slotProps={{ htmlInput: { min: 1, step: 1 } }}
            sx={{ width: 200 }}
          />
          <LoadingButton
            loading={reportLoading}
            loadingPosition="start"
            variant="contained"
            disableElevation
            startIcon={<PlayArrowRoundedIcon />}
            onClick={handleGenerate}
            disabled={!canGenerate}
            sx={{ height: 40 }}
          >
            {generated && isStale ? "Regenerate" : "Generate Report"}
          </LoadingButton>
          {generated && isStale && (
            <span className="h-[40px] flex items-center text-[12px] text-amber-700">
              Parameters changed: the table still shows the previous report
            </span>
          )}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden p-[16px] flex flex-col">
        <div className="flex-1 min-h-0 flex flex-col bg-white border border-neutral-200 rounded-lg shadow-sm overflow-hidden">
          {!generated && !totalRows ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-[10px] text-center px-[20px]">
              <div className="h-[56px] w-[56px] rounded-full bg-cyan-50 text-cyan-600 flex items-center justify-center">
                <AssessmentOutlinedIcon />
              </div>
              <Typography fontSize={16} fontWeight={600} className="text-slate-700">
                {reportLoading ? "Generating report..." : "No report yet"}
              </Typography>
              <Typography fontSize={13} className="text-slate-500 max-w-[420px]">
                Choose a device type, select a SKU and enter the number of
                devices to produce, then click <b>Generate Report</b>.
              </Typography>
            </div>
          ) : (
            <>
              {/* Report toolbar */}
              <div className="px-[16px] py-[10px] border-b border-neutral-200 flex flex-col gap-[10px]">
                <div className="flex items-center justify-between gap-[12px] flex-wrap">
                  <div className="flex items-center gap-[8px] flex-wrap">
                    <span className="text-[15px] font-semibold text-slate-700">
                      Component Report
                    </span>
                    {generated && (
                      <span className="text-[12px] text-slate-500">
                        {deviceLabel(generated.deviceType)} ·{" "}
                        <b className="text-slate-600">{generated.skuText}</b> ·{" "}
                        {generated.totalDevice.toLocaleString()} devices
                      </span>
                    )}
                    <Chip
                      size="small"
                      label={
                        filtersActive
                          ? `${displayedCount} of ${totalRows}`
                          : `${totalRows} rows`
                      }
                      sx={{ height: 22, fontSize: 12, fontWeight: 500 }}
                    />
                  </div>

                  <div className="flex items-center gap-[10px] ml-auto">
                    <TextField
                      size="small"
                      placeholder="Search part code or component name"
                      value={searchText}
                      onChange={(event) => setSearchText(event.target.value)}
                      disabled={!totalRows}
                      sx={{ width: 300 }}
                      slotProps={{
                        input: {
                          startAdornment: (
                            <InputAdornment position="start">
                              <SearchIcon fontSize="small" />
                            </InputAdornment>
                          ),
                          endAdornment: searchText ? (
                            <InputAdornment position="end">
                              <IconButton
                                size="small"
                                edge="end"
                                aria-label="Clear search"
                                onClick={() => setSearchText("")}
                              >
                                <CloseIcon fontSize="small" />
                              </IconButton>
                            </InputAdornment>
                          ) : undefined,
                        },
                      }}
                    />
                    <Tooltip
                      title={
                        selectedRows.length
                          ? "Export selected rows"
                          : "Export all rows"
                      }
                    >
                      <span>
                        <Button
                          variant="outlined"
                          startIcon={<FileDownloadOutlinedIcon />}
                          onClick={handleExport}
                          disabled={!totalRows}
                        >
                          Export
                        </Button>
                      </span>
                    </Tooltip>
                  </div>
                </div>

                {statusSummary.length > 0 && (
                  <div className="flex items-center gap-[8px] flex-wrap">
                    <span className="text-[12px] text-slate-500 mr-[2px]">
                      Status:
                    </span>
                    {statusSummary.map(({ label, count, tone }) => {
                      const active = statusFilter === label;
                      return (
                        <Chip
                          key={label}
                          size="small"
                          variant="outlined"
                          clickable
                          onClick={() =>
                            setStatusFilter(active ? "" : label)
                          }
                          label={`${label} · ${count}`}
                          sx={{
                            height: 24,
                            fontSize: 12,
                            fontWeight: 600,
                            textTransform: "capitalize",
                            border: "1px solid",
                            ...STATUS_TONE_SX[tone],
                            ...(active && {
                              boxShadow: `0 0 0 2px ${STATUS_TONE_SX[tone].borderColor}`,
                            }),
                          }}
                        />
                      );
                    })}
                    {statusFilter && (
                      <Button
                        size="small"
                        onClick={() => setStatusFilter("")}
                        sx={{ textTransform: "none", fontSize: 12 }}
                      >
                        Clear filter
                      </Button>
                    )}
                  </div>
                )}
              </div>

              <div className="ag-theme-quartz flex-1 min-h-0 overflow-hidden">
                <AgGridReact
                  ref={gridRef}
                  rowData={reportData ?? []}
                  columnDefs={columnDefs}
                  defaultColDef={defaultColDef}
                  loading={reportLoading}
                  loadingOverlayComponent={CustomLoadingOverlay}
                  overlayNoRowsTemplate={OverlayNoRowsTemplate}
                  pagination={false}
                  rowSelection="multiple"
                  suppressRowClickSelection
                  suppressCellFocus
                  enableCellTextSelection
                  animateRows
                  isExternalFilterPresent={isExternalFilterPresent}
                  doesExternalFilterPass={doesExternalFilterPass}
                  onModelUpdated={updateDisplayedCount}
                  onSelectionChanged={handleSelectionChanged}
                />
              </div>

              {/* Action bar */}
              <div className="h-[56px] shrink-0 border-t border-neutral-200 bg-neutral-50 px-[16px] flex items-center justify-between gap-[12px]">
                <div className="flex items-center gap-[10px] text-[13px] text-slate-500">
                  {selectedRows.length ? (
                    <>
                      <span className="font-medium text-slate-700">
                        {selectedRows.length} component
                        {selectedRows.length > 1 ? "s" : ""} selected
                      </span>
                      <Button
                        size="small"
                        color="inherit"
                        onClick={() => gridRef.current?.api?.deselectAll()}
                        sx={{ textTransform: "none" }}
                      >
                        Clear
                      </Button>
                    </>
                  ) : (
                    <span>Select components to create a purchase order</span>
                  )}
                  {dangerCount > 0 && (
                    <Button
                      size="small"
                      variant="text"
                      color="error"
                      startIcon={<DoneAllIcon fontSize="small" />}
                      onClick={selectShortages}
                      sx={{ textTransform: "none" }}
                    >
                      Select all shortages
                      {statusFilter || normalizedSearch ? " (in view)" : ""}
                    </Button>
                  )}
                </div>
                <LoadingButton
                  loading={componentPoDetailsLoading}
                  loadingPosition="start"
                  variant="contained"
                  disableElevation
                  startIcon={<ShoppingCartOutlinedIcon />}
                  onClick={handleCreatePO}
                  disabled={!selectedRows.length}
                >
                  Create PO
                  {selectedRows.length ? ` (${selectedRows.length})` : ""}
                </LoadingButton>
              </div>
            </>
          )}
        </div>
      </div>

      <CreatePOFromComponentsDrawer
        open={poDrawerOpen}
        setOpen={setPoDrawerOpen}
        details={poDetails}
        onSuccess={handlePoCreated}
      />
    </div>
  );
};

export default MasterComponentPercentageReport;
