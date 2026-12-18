import SkuBomParamsDrawer, {
  SkuBomLine,
} from "@/components/Drawers/master/SkuBomParamsDrawer";
import { fetchSkuBomReportAsync } from "@/features/master/componentPercentage/componentPercentageSlice";
import {
  SkuBomReportHeader,
  SkuBomReportItem,
} from "@/features/master/componentPercentage/componentPercentageType";
import { getComponentPoDetails } from "@/features/procurement/poSlices";
import { ComponentPoDetailsResponse } from "@/features/procurement/poTypes";
import CreatePOFromComponentsDrawer from "@/components/Drawers/procurement/CreatePOFromComponentsDrawer";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { showToast } from "@/utils/toasterContext";
import {
  centerAlignedColumn,
  leftAlignedColumn,
  rightAlignedColumn,
} from "@/utils/agGridAlignUtils";
import {
  extractCellKey,
  extractCellText,
  getStatusTone,
  ReportStatusCellRenderer,
  STATUS_TONE_SX,
  TONE_ORDER,
} from "./componentReportShared";
import {
  CellClassParams,
  ColDef,
  ColGroupDef,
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
import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import CloseIcon from "@mui/icons-material/Close";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import SearchIcon from "@mui/icons-material/Search";
import ShoppingCartOutlinedIcon from "@mui/icons-material/ShoppingCartOutlined";
import TuneRoundedIcon from "@mui/icons-material/TuneRounded";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const SKU_FIELD_PREFIX = "sku_wise.";
const STATUS_FIELD = "status";
const SEARCH_FIELDS = ["part_code", "component"];

const TEXT_COLUMNS: Record<string, { width: number; pinned?: "left" }> = {
  sr_no: { width: 80, pinned: "left" },
  part_code: { width: 110, pinned: "left" },
  component: { width: 260 },
  uom: { width: 110 },
};
const NUMBER_COLUMN_WIDTH = 120;
const SKU_COLUMN_WIDTH = 140;

const rowStatus = (row?: SkuBomReportItem) =>
  extractCellText(row?.[STATUS_FIELD]);

const formatNumber = (value: unknown) => {
  if (value === null || value === undefined || value === "") return "-";
  const numeric = Number(value);
  return Number.isNaN(numeric)
    ? String(value)
    : numeric.toLocaleString(undefined, { maximumFractionDigits: 2 });
};

const headerClass = (align: string) => [
  "[&_.ag-header-cell-text]:text-[11px]",
  "[&_.ag-header-cell-text]:font-bold",
  align,
];

const baseCellStyle = {
  lineHeight: "20px",
  paddingTop: 8,
  paddingBottom: 8,
  fontSize: 12,
};

const numberColumn = (
  colId: string,
  headerName: string,
  getValue: (row?: SkuBomReportItem) => unknown,
  width = NUMBER_COLUMN_WIDTH,
): ColDef<SkuBomReportItem> => ({
  colId,
  headerName,
  width,
  minWidth: width,
  wrapText: true,
  autoHeight: true,
  headerClass: headerClass(rightAlignedColumn.headerClass),
  valueGetter: (params) => {
    const value = getValue(params.data);
    const numeric = Number(value);
    return value === null || value === undefined || Number.isNaN(numeric)
      ? value
      : numeric;
  },
  valueFormatter: (params) => formatNumber(params.value),
  cellStyle: (params: CellClassParams<SkuBomReportItem>) => {
    const value = Number(params.value);
    const negative = colId === "available_stock" && value < 0;
    const toBuy = colId === "need_to_purchase" && value > 0;
    return {
      ...rightAlignedColumn.cellStyle,
      ...baseCellStyle,
      ...(negative && { color: "#b91c1c" }),
      ...(toBuy && { color: "#b91c1c", fontWeight: 600 }),
    };
  },
});

const buildColumnDefs = (
  headers: SkuBomReportHeader[],
  skuNames: Record<string, string>,
): (ColDef<SkuBomReportItem> | ColGroupDef<SkuBomReportItem>)[] => {
  const columns: (ColDef<SkuBomReportItem> | ColGroupDef<SkuBomReportItem>)[] =
    [];
  let skuGroup: ColGroupDef<SkuBomReportItem> | null = null;

  headers.forEach(({ field, headerName }) => {
    if (field.startsWith(SKU_FIELD_PREFIX)) {
      const skuId = field.slice(SKU_FIELD_PREFIX.length);
      if (!skuGroup) {
        skuGroup = {
          headerName: "SKU-wise Requirement",
          headerClass: headerClass(centerAlignedColumn.headerClass),
          children: [],
        };
        columns.push(skuGroup);
      }
      skuGroup.children.push(
        numberColumn(
          field,
          skuNames[skuId] ?? headerName,
          (row) => row?.sku_wise?.[skuId],
          SKU_COLUMN_WIDTH,
        ),
      );
      return;
    }

    if (field === STATUS_FIELD) {
      columns.push({
        colId: field,
        field,
        headerName,
        width: 140,
        minWidth: 140,
        pinned: "left",
        wrapText: true,
        autoHeight: true,
        headerClass: headerClass(leftAlignedColumn.headerClass),
        cellStyle: { ...leftAlignedColumn.cellStyle, ...baseCellStyle },
        cellRenderer: ReportStatusCellRenderer,
      });
      return;
    }

    const text = TEXT_COLUMNS[field];
    if (text) {
      columns.push({
        colId: field,
        headerName,
        width: text.width,
        minWidth: text.width,
        pinned: text.pinned,
        wrapText: true,
        autoHeight: true,
        headerClass: headerClass(leftAlignedColumn.headerClass),
        cellStyle: { ...leftAlignedColumn.cellStyle, ...baseCellStyle },
        valueGetter: (params) => extractCellText(params.data?.[field]) || "-",
      });
      return;
    }

    columns.push(
      numberColumn(field, headerName, (row) => row?.[field]),
    );
  });

  return columns;
};

const MasterSkuBomReport: React.FC = () => {
  const dispatch = useAppDispatch();
  const { skuBomData, skuBomHeaders, skuBomLoading } = useAppSelector(
    (state) => state.componentPercentage,
  );
  const { componentPoDetailsLoading } = useAppSelector((state) => state.po);

  const [paramsOpen, setParamsOpen] = useState(false);
  const [generatedLines, setGeneratedLines] = useState<SkuBomLine[] | null>(
    null,
  );

  const gridRef = useRef<AgGridReact<SkuBomReportItem>>(null);
  const [selectedRows, setSelectedRows] = useState<SkuBomReportItem[]>([]);
  const [searchText, setSearchText] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [displayedCount, setDisplayedCount] = useState(0);
  const [poDrawerOpen, setPoDrawerOpen] = useState(false);
  const [poDetails, setPoDetails] = useState<
    ComponentPoDetailsResponse["data"] | null
  >(null);

  const handleGenerate = (lines: SkuBomLine[]) => {
    const payload = lines.map((line) => ({ sku: line.sku.id, qty: line.qty }));

    dispatch(fetchSkuBomReportAsync(payload)).then((res: any) => {
      const response = res.payload?.data;
      if (response?.success) {
        setGeneratedLines(lines);
        setParamsOpen(false);
        setStatusFilter("");
        setSearchText("");
        setSelectedRows([]);
        if (response.message) {
          showToast(response.message, response.data?.length ? "success" : "info");
        }
      } else if (response?.message) {
        showToast(response.message, "error");
      }
    });
  };

  // Column headers for SKU columns come back as ids; show the SKU names instead.
  const skuNames = useMemo(
    () =>
      Object.fromEntries(
        (generatedLines ?? []).map((line) => [line.sku.id, line.sku.text]),
      ),
    [generatedLines],
  );

  const columnDefs = useMemo<
    (ColDef<SkuBomReportItem> | ColGroupDef<SkuBomReportItem>)[]
  >(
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
        sortable: false,
        resizable: false,
        lockPosition: true,
        suppressMovable: true,
        headerClass: centerAlignedColumn.headerClass,
        cellStyle: {
          ...centerAlignedColumn.cellStyle,
          display: "flex",
          alignItems: "center",
        },
      },
      ...buildColumnDefs(skuBomHeaders ?? [], skuNames),
    ],
    [skuBomHeaders, skuNames],
  );

  const defaultColDef = useMemo<ColDef>(
    () => ({
      filter: false,
      sortable: true,
      resizable: true,
      suppressHeaderMenuButton: true,
      wrapHeaderText: true,
      autoHeaderHeight: true,
    }),
    [],
  );

  const statusSummary = useMemo(() => {
    if (!skuBomData?.length) return [];
    const counts = new Map<string, number>();
    skuBomData.forEach((row) => {
      const label = rowStatus(row);
      if (label) counts.set(label, (counts.get(label) ?? 0) + 1);
    });
    return Array.from(counts.entries())
      .map(([label, count]) => ({ label, count, tone: getStatusTone(label) }))
      .sort((a, b) => TONE_ORDER.indexOf(a.tone) - TONE_ORDER.indexOf(b.tone));
  }, [skuBomData]);

  const dangerCount = statusSummary
    .filter((s) => s.tone === "danger")
    .reduce((sum, s) => sum + s.count, 0);

  const normalizedSearch = searchText.trim().toLowerCase();
  const filtersActive = normalizedSearch.length > 0 || !!statusFilter;

  const isExternalFilterPresent = useCallback(
    () => filtersActive,
    [filtersActive],
  );

  const doesExternalFilterPass = useCallback(
    (node: IRowNode<SkuBomReportItem>) => {
      if (statusFilter && rowStatus(node.data) !== statusFilter) return false;
      if (!normalizedSearch) return true;
      return SEARCH_FIELDS.some((field) =>
        extractCellText(node.data?.[field])
          .toLowerCase()
          .includes(normalizedSearch),
      );
    },
    [normalizedSearch, statusFilter],
  );

  useEffect(() => {
    gridRef.current?.api?.onFilterChanged();
  }, [normalizedSearch, statusFilter]);

  const updateDisplayedCount = useCallback(() => {
    setDisplayedCount(gridRef.current?.api?.getDisplayedRowCount() ?? 0);
  }, []);

  const handleSelectionChanged = (
    event: SelectionChangedEvent<SkuBomReportItem>,
  ) => {
    setSelectedRows(event.api.getSelectedRows());
  };

  const selectShortages = () => {
    gridRef.current?.api?.forEachNodeAfterFilter((node) => {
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
      new Set(
        selectedRows.map((row) => extractCellKey(row.component)).filter(Boolean),
      ),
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
    if (!generatedLines) return;
    gridRef.current?.api?.exportDataAsExcel({
      sheetName: "SKU BOM Report",
      fileName: `SKU_BOM_Report_${generatedLines.length}_SKUs.xlsx`,
      columnKeys: (skuBomHeaders ?? []).map((h) => h.field),
      onlySelected: selectedRows.length > 0,
    });
  };

  const totalRows = skuBomData?.length ?? 0;
  const totalUnits = (generatedLines ?? []).reduce((sum, l) => sum + l.qty, 0);

  return (
    <div className="h-full bg-slate-50 flex flex-col">
      {/* Header */}
      <div className="bg-white border-b border-neutral-200 shrink-0">
        <div className="px-[20px] h-[64px] flex items-center justify-between gap-[12px]">
          <div className="flex items-center gap-[12px]">
            <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <AccountTreeOutlinedIcon fontSize="small" />
            </div>
            <div>
              <Typography
                component="h1"
                fontSize={17}
                fontWeight={600}
                className="text-slate-700 leading-tight"
              >
                Multi-SKU RM Planning
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                Combine component requirements across several SKUs and
                quantities
              </Typography>
            </div>
          </div>
          <Button
            variant="contained"
            disableElevation
            startIcon={
              generatedLines ? <TuneRoundedIcon /> : <PlayArrowRoundedIcon />
            }
            onClick={() => setParamsOpen(true)}
          >
            {generatedLines ? "Change SKUs" : "Generate Report"}
          </Button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden p-[16px] flex flex-col">
        <div className="flex-1 min-h-0 flex flex-col bg-white border border-neutral-200 rounded-lg shadow-sm overflow-hidden">
          {!generatedLines ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-[10px] text-center px-[20px]">
              <div className="h-[56px] w-[56px] rounded-full bg-cyan-50 text-cyan-600 flex items-center justify-center">
                <AccountTreeOutlinedIcon />
              </div>
              <Typography fontSize={16} fontWeight={600} className="text-slate-700">
                {skuBomLoading ? "Generating report..." : "No report yet"}
              </Typography>
              <Typography fontSize={13} className="text-slate-500 max-w-[440px]">
                Click <b>Generate Report</b>, enter total devices for the SKUs
                you want to produce, then generate.
              </Typography>
              <Button
                variant="outlined"
                startIcon={<PlayArrowRoundedIcon />}
                onClick={() => setParamsOpen(true)}
                sx={{ mt: 1 }}
              >
                Generate Report
              </Button>
            </div>
          ) : (
            <>
              {/* Report toolbar */}
              <div className="px-[16px] py-[10px] border-b border-neutral-200 flex flex-col gap-[10px]">
                <div className="flex items-center justify-between gap-[12px] flex-wrap">
                  <div className="flex items-center gap-[8px] flex-wrap">
                    <span className="text-[15px] font-semibold text-slate-700">
                      BOM Report
                    </span>
                    <Tooltip
                      title={
                        <div className="flex flex-col gap-[2px] py-[2px]">
                          {generatedLines.map((line) => (
                            <span key={line.sku.id}>
                              {line.sku.text}: {line.qty.toLocaleString()}
                            </span>
                          ))}
                        </div>
                      }
                    >
                      <button
                        type="button"
                        onClick={() => setParamsOpen(true)}
                        className="text-[12px] text-slate-500 underline decoration-dotted underline-offset-2 hover:text-cyan-700"
                      >
                        {generatedLines.length} SKU
                        {generatedLines.length > 1 ? "s" : ""} ·{" "}
                        {totalUnits.toLocaleString()} devices
                      </button>
                    </Tooltip>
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
                          onClick={() => setStatusFilter(active ? "" : label)}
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
                  rowData={skuBomData ?? []}
                  columnDefs={columnDefs}
                  defaultColDef={defaultColDef}
                  loading={skuBomLoading}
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
                      {filtersActive ? " (in view)" : ""}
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

      <SkuBomParamsDrawer
        open={paramsOpen}
        onClose={() => setParamsOpen(false)}
        loading={skuBomLoading}
        onGenerate={handleGenerate}
      />

      <CreatePOFromComponentsDrawer
        open={poDrawerOpen}
        setOpen={setPoDrawerOpen}
        details={poDetails}
        onSuccess={handlePoCreated}
      />
    </div>
  );
};

export default MasterSkuBomReport;
