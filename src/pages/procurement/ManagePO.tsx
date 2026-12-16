import React, {
  useCallback,
  useMemo,
  useRef,
  useState,
} from "react";

import * as XLSX from "xlsx";
import dayjs, { Dayjs } from "dayjs";
import { ColDef, ICellRendererParams } from "@ag-grid-community/core";
import { AgGridReact } from "@ag-grid-community/react";
import LoadingButton from "@mui/lab/LoadingButton";
import {
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  InputAdornment,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import RefreshIcon from "@mui/icons-material/Refresh";
import CloseIcon from "@mui/icons-material/Close";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import CancelOutlinedIcon from "@mui/icons-material/CancelOutlined";
import WarningAmberRoundedIcon from "@mui/icons-material/WarningAmberRounded";
import FilterListIcon from "@mui/icons-material/FilterList";
import KeyboardDoubleArrowLeftIcon from "@mui/icons-material/KeyboardDoubleArrowLeft";
import DateRangeIcon from "@mui/icons-material/DateRange";
import TagIcon from "@mui/icons-material/Tag";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import { StatusChipCellRenderer } from "@/components/reusable/StatusChip";
import CustomPagination from "@/components/reusable/CustomPagination";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import RangeSelect from "@/components/reusable/antSelecters/RangeSelect";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import {
  cancelPO,
  getListofPo,
  poPrint,
  setDateRange,
} from "@/features/procurement/poSlices";
import { showToast } from "@/utils/toasterContext";
import { rangePresets } from "@/utils/rangePresets";
import {
  leftAlignedColumn,
  rightAlignedColumn,
} from "@/utils/agGridAlignUtils";

type SearchMode = "datewise" | "powise";
type Query = { wise: SearchMode; data: string; label: string };

const DEFAULT_PAGE_SIZE = 20;

const EMPTY_STATE_HTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;color:#64748b">
  <span style="font-size:15px;font-weight:600;color:#334155">No search yet</span>
  <span style="font-size:13px">Pick a date range or enter a PO number, then press Search.</span>
</div>`;

const REASON_MAX = 500;
const statusKey = (v: unknown) =>
  String(v ?? "")
    .trim()
    .toUpperCase();

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const ManagePO: React.FC = () => {
  const dispatch = useAppDispatch();
  const { managePoData, loading, cancelLoading } = useAppSelector(
    (state) => state.po,
  );
  const gridRef = useRef<AgGridReact<any>>(null);

  const [collapsed, setCollapsed] = useState(false);
  const [mode, setMode] = useState<SearchMode>("datewise");
  const [po, setPo] = useState("");
  const [date, setDate] = useState<{ from: Dayjs | null; to: Dayjs | null }>({
    from: null,
    to: null,
  });
  const [query, setQuery] = useState<Query | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [printingId, setPrintingId] = useState<string | null>(null);
  const [cancelRow, setCancelRow] = useState<any>(null);
  const [cancelReason, setCancelReason] = useState("");
  const [reasonTouched, setReasonTouched] = useState(false);

  const rows: any[] = useMemo(
    () => (query && Array.isArray(managePoData?.data) ? managePoData.data : []),
    [managePoData, query],
  );
  const pagination = managePoData?.pagination;
  const totalRecords: number = pagination?.total ?? rows.length;
  const fetchList = useCallback(
    (q: Query, page: number, limit: number) => {
      dispatch(getListofPo({ wise: q.wise, data: q.data, page, limit }));
    },
    [dispatch],
  );

  const handleSearch = () => {
    let q: Query;
    if (mode === "powise") {
      const value = po.trim();
      if (!value) {
        showToast("Please enter a PO number", "error");
        return;
      }
      q = { wise: "powise", data: value, label: `PO ${value}` };
    } else {
      if (!date.from || !date.to) {
        showToast("Please select a date range", "error");
        return;
      }
      const from = dayjs(date.from).format("DD-MM-YYYY");
      const to = dayjs(date.to).format("DD-MM-YYYY");
      q = {
        wise: "datewise",
        data: `${from}-${to}`,
        label: `${dayjs(date.from).format("DD MMM YYYY")} – ${dayjs(date.to).format("DD MMM YYYY")}`,
      };
      dispatch(setDateRange(q.data as any));
    }
    setQuery(q);
    setCurrentPage(1);
    fetchList(q, 1, pageSize);
  };

  const handleReset = () => {
    setPo("");
    setDate({ from: null, to: null });
  };

  const handlePageChange = (page: number) => {
    if (!query) return;
    setCurrentPage(page);
    fetchList(query, page, pageSize);
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
    if (query) fetchList(query, 1, size);
  };

  const handleRefresh = () => {
    if (query) fetchList(query, currentPage, pageSize);
  };

  const handleDownloadPdf = useCallback(
    (row: any) => {
      const id = row?.po_transaction;
      if (!id) return;
      setPrintingId(id);
      dispatch(poPrint({ id }))
        .then((res: any) => {
          if (res.meta?.requestStatus === "rejected")
            showToast(res.payload?.message || "Failed to download PO", "error");
        })
        .finally(() => setPrintingId(null));
    },
    [dispatch],
  );

  const openCancel = useCallback((row: any) => {
    setCancelRow(row);
    setCancelReason("");
    setReasonTouched(false);
  }, []);

  const closeCancel = () => {
    if (cancelLoading) return;
    setCancelRow(null);
  };

  const handleSubmitCancel = () => {
    const remark = cancelReason.trim();
    if (!remark) {
      setReasonTouched(true);
      return;
    }
    dispatch(
      cancelPO({ purchase_order: cancelRow?.po_transaction, remark }),
    ).then((res: any) => {
      if (res.payload?.data?.success) {
        showToast(
          res.payload?.data?.message || "PO cancelled successfully",
          "success",
        );
        setCancelRow(null);
        handleRefresh();
      } else {
        showToast(
          res.payload?.data?.message ||
            res.error?.message ||
            "Failed to cancel PO",
          "error",
        );
      }
    });
  };

  const columnDefs = useMemo<ColDef[]>(
    () => [
      {
        headerName: "#",
        valueGetter: (p: any) =>
          (currentPage - 1) * pageSize + (p.node?.rowIndex ?? 0) + 1,
        width: 70,
        maxWidth: 70,
        sortable: false,
      },
      {
        headerName: "PO Number",
        field: "po_transaction",
        minWidth: 170,
        cellClass: "font-mono font-[500] text-slate-700",
        ...leftAlignedColumn,
      },
      {
        headerName: "Created At",
        field: "po_reg_date",
        minWidth: 120,
        ...leftAlignedColumn,
      },
      {
        headerName: "Status",
        field: "po_status",
        minWidth: 120,
        cellRenderer: StatusChipCellRenderer,
        ...leftAlignedColumn,
      },
      {
        headerName: "Vendor Id",
        field: "vendor_id",
        minWidth: 110,
        ...leftAlignedColumn,
      },
      {
        headerName: "Vendor Name",
        field: "vendor_name",
        flex: 1,
        minWidth: 200,
        tooltipField: "vendor_name",
        ...leftAlignedColumn,
      },
      {
        headerName: "Part Code",
        field: "Item_code",
        minWidth: 120,
        ...leftAlignedColumn,
      },
      {
        headerName: "Component Name",
        field: "item_name",
        flex: 1,
        minWidth: 200,
        tooltipField: "item_name",
        ...leftAlignedColumn,
      },
      {
        headerName: "Order Qty",
        field: "po_order_qty",
        minWidth: 110,
        comparator: (a, b) => num(a) - num(b),
        ...rightAlignedColumn,
      },
      {
        headerName: "Pending Qty",
        field: "po_pending_qty",
        minWidth: 120,
        comparator: (a, b) => num(a) - num(b),
        cellClassRules: {
          "text-amber-700 font-[600]": (p: any) => num(p.value) > 0,
          "text-slate-400": (p: any) => num(p.value) === 0,
        },
        ...rightAlignedColumn,
      },
      {
        headerName: "Created By",
        field: "po_reg_by",
        minWidth: 140,
        ...leftAlignedColumn,
      },
      {
        headerName: "Actions",
        colId: "actions",
        pinned: "right",
        sortable: false,
        width: 110,
        maxWidth: 110,
        cellRenderer: (params: ICellRendererParams) => {
          const busy = printingId === params.data?.po_transaction;
          const alreadyCancelled = statusKey(params.data?.po_status).includes(
            "CANCEL",
          );
  
          const pendingQty = num(params.data?.po_pending_qty);
          const orderQty = num(params.data?.po_order_qty);
          const fullyReceived = pendingQty <= 0;
          const partiallyReceived = !fullyReceived && pendingQty < orderQty;
          const cancelDisabled = alreadyCancelled || fullyReceived || partiallyReceived;
          const cancelTooltip = alreadyCancelled
            ? "Already cancelled"
            : fullyReceived
              ? "Fully received – nothing pending to cancel"
              : partiallyReceived
                ? "Partially received – cannot cancel"
                : "Cancel PO";
          return (
            <div className="flex items-center gap-[2px] h-full">
              <Tooltip title="Download PO PDF">
                <span>
                  <IconButton
                    size="small"
                    color="primary"
                    disabled={Boolean(printingId)}
                    onClick={() => handleDownloadPdf(params.data)}
                  >
                    {busy ? (
                      <CircularProgress size={16} />
                    ) : (
                      <PictureAsPdfOutlinedIcon fontSize="small" />
                    )}
                  </IconButton>
                </span>
              </Tooltip>
              <Tooltip title={cancelTooltip}>
                <span>
                  <IconButton
                    size="small"
                    color="error"
                    disabled={cancelDisabled}
                    onClick={() => openCancel(params.data)}
                  >
                    <CancelOutlinedIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </div>
          );
        },
      },
    ],
    [currentPage, pageSize, printingId, handleDownloadPdf, openCancel],
  );

  // Exports the rows on the current page
  const handleExportExcel = () => {
    if (!rows.length) {
      showToast("No data to export", "error");
      return;
    }
    const exportCols = columnDefs.filter((col) => col.field);
    const data = rows.map((row) =>
      Object.fromEntries(
        exportCols.map((col) => [
          col.headerName,
          row?.[col.field as string] ?? "",
        ]),
      ),
    );
    const worksheet = XLSX.utils.json_to_sheet(data);
    worksheet["!cols"] = exportCols.map((col) => ({
      wch: Math.max(String(col.headerName).length + 2, 14),
    }));
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Manage PO");
    XLSX.writeFile(workbook, `manage_po_${dayjs().format("DD-MM-YYYY")}.xlsx`);
  };

  const defaultColDef = useMemo<ColDef>(
    () => ({ filter: false, sortable: true, suppressHeaderMenuButton: true }),
    [],
  );

  const canSearch =
    mode === "powise" ? Boolean(po.trim()) : Boolean(date.from && date.to);

  return (
    <div className="flex bg-white h-[calc(100vh-100px)] overflow-hidden">
      {/* Filter panel */}
      <aside
        className={`shrink-0 flex flex-col border-r border-neutral-200 transition-all duration-200 overflow-hidden ${collapsed ? "w-0 border-r-0" : "w-[340px]"}`}
      >
        <div className="h-[64px] shrink-0 flex items-center justify-between gap-[12px] px-[16px] border-b border-neutral-200 bg-neutral-50">
          <div className="flex items-center gap-[12px] min-w-0">
            <div className="h-[36px] w-[36px] shrink-0 rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <ReceiptLongIcon fontSize="small" />
            </div>
            <div className="min-w-0">
              <Typography
                component="h1"
                fontSize={17}
                fontWeight={600}
                className="text-slate-700 leading-tight"
              >
                Manage PO
              </Typography>
              <Typography fontSize={12} className="text-slate-500 truncate">
                Download or cancel purchase orders
              </Typography>
            </div>
          </div>
          <Tooltip title="Hide filters">
            <IconButton size="small" onClick={() => setCollapsed(true)}>
              <KeyboardDoubleArrowLeftIcon fontSize="small" />
            </IconButton>
          </Tooltip>
        </div>

        <form
          className="flex-1 min-h-0 overflow-y-auto p-[16px] flex flex-col gap-[18px]"
          onSubmit={(e) => {
            e.preventDefault();
            handleSearch();
          }}
        >
          <div className="flex flex-col gap-[8px]">
            <Typography
              fontSize={12}
              fontWeight={600}
              className="text-slate-500 uppercase tracking-wide"
            >
              Search by
            </Typography>
            <ToggleButtonGroup
              fullWidth
              size="small"
              exclusive
              color="primary"
              value={mode}
              onChange={(_, v: SearchMode | null) => v && setMode(v)}
            >
              <ToggleButton
                value="datewise"
                sx={{ textTransform: "none", gap: 1 }}
              >
                <DateRangeIcon fontSize="small" /> Date range
              </ToggleButton>
              <ToggleButton
                value="powise"
                sx={{ textTransform: "none", gap: 1 }}
              >
                <TagIcon fontSize="small" /> PO number
              </ToggleButton>
            </ToggleButtonGroup>
          </div>

          {mode === "datewise" ? (
            <div className="flex flex-col gap-[6px]">
              <Typography
                fontSize={13}
                fontWeight={500}
                className="text-slate-600"
              >
                PO created between
              </Typography>
              <RangeSelect
                value={date}
                onChange={setDate}
                disabledDate={(current) =>
                  current ? current > dayjs().endOf("day") : false
                }
                format="DD/MM/YYYY"
                presets={rangePresets}
                placeholder={["Start date", "End date"]}
              />
              <Typography fontSize={12} className="text-slate-400">
                Use the presets in the picker for quick ranges.
              </Typography>
            </div>
          ) : (
            <TextField
              label="PO Number"
              placeholder="e.g. PO/25-26/0001"
              value={po}
              autoFocus
              onChange={(e) => setPo(e.target.value)}
              helperText="Press Enter to search"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <TagIcon fontSize="small" />
                  </InputAdornment>
                ),
                endAdornment: po ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      aria-label="Clear PO number"
                      onClick={() => setPo("")}
                    >
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : undefined,
              }}
            />
          )}

          {/* hidden submit so Enter works from any field */}
          <button type="submit" hidden />
        </form>

        <div className="h-[60px] shrink-0 flex items-center justify-end gap-[8px] px-[16px] border-t border-neutral-200 bg-neutral-50">
          <Button
            variant="text"
            onClick={handleReset}
            disabled={loading || !canSearch}
          >
            Reset
          </Button>
          <LoadingButton
            variant="contained"
            loading={loading}
            loadingPosition="start"
            startIcon={<SearchIcon fontSize="small" />}
            onClick={handleSearch}
          >
            Search
          </LoadingButton>
        </div>
      </aside>

      {/* Results */}
      <section className="flex-1 min-w-0 flex flex-col">
        <div className="h-[64px] shrink-0 flex items-center justify-between gap-[12px] px-[16px] border-b border-neutral-200 bg-neutral-50">
          <div className="flex items-center gap-[10px] min-w-0">
            {collapsed && (
              <Tooltip title="Show filters">
                <IconButton size="small" onClick={() => setCollapsed(false)}>
                  <FilterListIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            )}
            <div className="min-w-0">
              <div className="flex items-baseline gap-[8px]">
                <Typography
                  fontSize={16}
                  fontWeight={600}
                  className="text-slate-700"
                >
                  Results
                </Typography>
                {query && (
                  <Typography fontSize={12} className="text-slate-500">
                    {totalRecords.toLocaleString()} records
                  </Typography>
                )}
              </div>
              {query ? (
                <Chip
                  size="small"
                  variant="outlined"
                  label={query.label}
                  icon={
                    query.wise === "datewise" ? <DateRangeIcon /> : <TagIcon />
                  }
                  sx={{ mt: 0.25, height: 22, fontSize: 12 }}
                />
              ) : (
                <Typography fontSize={12} className="text-slate-400">
                  No search run yet
                </Typography>
              )}
            </div>
          </div>

          <div className="flex items-center gap-[8px]">
            <Tooltip title="Refresh">
              <span>
                <IconButton
                  onClick={handleRefresh}
                  disabled={!query || loading}
                >
                  <RefreshIcon />
                </IconButton>
              </span>
            </Tooltip>
            <Button
              variant="outlined"
              size="small"
              startIcon={<FileDownloadOutlinedIcon fontSize="small" />}
              disabled={!rows.length || loading}
              onClick={handleExportExcel}
            >
              Export Excel
            </Button>
          </div>
        </div>

        <div className="ag-theme-quartz flex-1 min-h-0">
          <AgGridReact
            ref={gridRef}
            loadingOverlayComponent={CustomLoadingOverlay}
            loading={loading}
            overlayNoRowsTemplate={
              query ? OverlayNoRowsTemplate : EMPTY_STATE_HTML
            }
            suppressCellFocus={true}
            rowData={rows}
            columnDefs={columnDefs}
            defaultColDef={defaultColDef}
            tooltipShowDelay={300}
            enableCellTextSelection={true}
          />
        </div>

        {query && pagination && (
          <div className="shrink-0 border-t border-neutral-200">
            <CustomPagination
              currentPage={currentPage}
              totalPages={pagination?.total_pages}
              totalRecords={pagination?.total}
              onPageChange={handlePageChange}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
            />
          </div>
        )}
      </section>

      <Dialog
        open={Boolean(cancelRow)}
        onClose={closeCancel}
        maxWidth="sm"
        fullWidth
      >
        <DialogTitle
          sx={{ display: "flex", alignItems: "center", gap: 1.5, pb: 1 }}
        >
          <span className="h-[36px] w-[36px] rounded-full bg-red-50 text-red-600 flex items-center justify-center">
            <WarningAmberRoundedIcon fontSize="small" />
          </span>
          <span>
            <Typography
              fontSize={17}
              fontWeight={600}
              className="text-slate-800 leading-tight"
            >
              Cancel purchase order?
            </Typography>
            <Typography fontSize={12} className="text-slate-500">
              This cannot be undone.
            </Typography>
          </span>
        </DialogTitle>
        <DialogContent>
          <div className="rounded-md border border-neutral-200 bg-neutral-50 px-[14px] py-[10px] mb-[16px] grid grid-cols-[110px_1fr] gap-y-[4px] text-[13px]">
            <span className="text-slate-500">PO Number</span>
            <span className="font-mono font-[600] text-slate-800">
              {cancelRow?.po_transaction ?? "-"}
            </span>
            <span className="text-slate-500">Vendor</span>
            <span className="text-slate-800">
              {cancelRow?.vendor_name ?? "-"}
            </span>
            <span className="text-slate-500">Component</span>
            <span className="text-slate-800">
              {cancelRow?.item_name ?? "-"}
            </span>
            <span className="text-slate-500">Pending Qty</span>
            <span className="text-slate-800">
              {cancelRow?.po_pending_qty ?? "-"} of{" "}
              {cancelRow?.po_order_qty ?? "-"}
            </span>
          </div>
          <TextField
            fullWidth
            autoFocus
            label="Reason for cancellation"
            multiline
            minRows={3}
            value={cancelReason}
            onChange={(e) =>
              setCancelReason(e.target.value.slice(0, REASON_MAX))
            }
            onBlur={() => setReasonTouched(true)}
            required
            error={reasonTouched && !cancelReason.trim()}
            helperText={
              reasonTouched && !cancelReason.trim()
                ? "Reason is required"
                : `${cancelReason.length}/${REASON_MAX}`
            }
            FormHelperTextProps={{
              sx: {
                textAlign:
                  reasonTouched && !cancelReason.trim() ? "left" : "right",
              },
            }}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={closeCancel} disabled={cancelLoading}>
            Keep PO
          </Button>
          <LoadingButton
            onClick={handleSubmitCancel}
            loading={cancelLoading}
            variant="contained"
            color="error"
            disabled={!cancelReason.trim()}
          >
            Cancel PO
          </LoadingButton>
        </DialogActions>
      </Dialog>
    </div>
  );
};

export default ManagePO;
