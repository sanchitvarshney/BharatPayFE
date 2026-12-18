import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import dayjs, { Dayjs } from "dayjs";
import { ColDef, ICellRendererParams } from "@ag-grid-community/core";
import { AgGridReact } from "@ag-grid-community/react";
import LoadingButton from "@mui/lab/LoadingButton";
import {
  Autocomplete,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  InputAdornment,
  MenuItem,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
} from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import TaskAltIcon from "@mui/icons-material/TaskAlt";
import FilterListIcon from "@mui/icons-material/FilterList";
import KeyboardDoubleArrowLeftIcon from "@mui/icons-material/KeyboardDoubleArrowLeft";
import DateRangeIcon from "@mui/icons-material/DateRange";
import TagIcon from "@mui/icons-material/Tag";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import { StatusChipCellRenderer } from "@/components/reusable/StatusChip";
import CustomPagination from "@/components/reusable/CustomPagination";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import RangeSelect from "@/components/reusable/antSelecters/RangeSelect";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getListofCompletedPo, poPrint, setDateRange } from "@/features/procurement/poSlices";
import { showToast } from "@/utils/toasterContext";
import { rangePresets } from "@/utils/rangePresets";
import axiosInstance from "@/api/axiosInstance";
import useDebounce from "@/hooks/useDebounce";
import { leftAlignedColumn, rightAlignedColumn } from "@/utils/agGridAlignUtils";

type SearchMode = "datewise" | "powise";
type PoStatus = "ALL" | "PENDING" | "COMPLETED" | "SHORT_CLOSED";
type Query = { wise: SearchMode; data: string; label: string; status?: PoStatus };

const STATUS_OPTIONS: { value: PoStatus; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "PENDING", label: "Pending" },
  { value: "COMPLETED", label: "Completed" },
  { value: "SHORT_CLOSED", label: "Short Closed" },
];

const DEFAULT_PAGE_SIZE = 20;

const EMPTY_STATE_HTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;color:#64748b">
  <span style="font-size:15px;font-weight:600;color:#334155">No search yet</span>
  <span style="font-size:13px">Pick a date range or enter a PO number, then press Search.</span>
</div>`;

const PO_PREFIX = "MSC/PO/26-27/";
const SUGGESTION_DEBOUNCE_MS = 500;

// The suggestions API may return plain strings or objects; normalise to PO numbers
const toPoNumber = (item: any): string =>
  typeof item === "string" ? item : String(item?.po_transaction_code ?? item?.po_number ?? item?.text ?? item?.label ?? item?.value ?? item?.id ?? "");

const num = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
};

const CompletedPO: React.FC = () => {
  const dispatch = useAppDispatch();
  const { completedPoData, loading } = useAppSelector((state) => state.po);
  const gridRef = useRef<AgGridReact<any>>(null);

  const [collapsed, setCollapsed] = useState(false);
  const [mode, setMode] = useState<SearchMode>("datewise");
  const [po, setPo] = useState(PO_PREFIX);
  const [poOptions, setPoOptions] = useState<string[]>([]);
  const [poLoading, setPoLoading] = useState(false);
  const selectedPoRef = useRef<string | null>(null);
  const [date, setDate] = useState<{ from: Dayjs | null; to: Dayjs | null }>({ from: null, to: null });
  const [status, setStatus] = useState<PoStatus>("ALL");
  const [query, setQuery] = useState<Query | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(DEFAULT_PAGE_SIZE);
  const [printingId, setPrintingId] = useState<string | null>(null);

  const rows: any[] = useMemo(() => (query && Array.isArray(completedPoData?.data) ? completedPoData.data : []), [completedPoData, query]);
  const pagination = completedPoData?.pagination;
  // The server's pagination block is the source of truth (it may not honour the requested limit)
  const serverPage = Number(pagination?.page) || currentPage;
  const serverLimit = Number(pagination?.limit) || pageSize;
  const totalRecords: number = Number(pagination?.total) || rows.length;
  const totalPages: number = Math.max(1, Number(pagination?.total_pages) || Math.ceil(totalRecords / serverLimit));

  // Fetch PO suggestions only after the user stops typing for SUGGESTION_DEBOUNCE_MS
  const debouncedPo = useDebounce(po.trim(), SUGGESTION_DEBOUNCE_MS);
  useEffect(() => {
    if (mode !== "powise") return;
    const search = debouncedPo;
    // Nothing typed after the prefix, or the value was just picked from the list → no call
    if (!search || search === PO_PREFIX || search === selectedPoRef.current) {
      setPoOptions([]);
      setPoLoading(false);
      return;
    }
    let cancelled = false;
    setPoLoading(true);
    axiosInstance
      .get("/po/po-suggestions", { params: { search } })
      .then((res) => {
        const list = Array.isArray(res.data?.data) ? res.data.data : Array.isArray(res.data) ? res.data : [];
        if (!cancelled) setPoOptions(Array.from(new Set<string>(list.map(toPoNumber).filter(Boolean))));
      })
      .catch(() => {
        if (!cancelled) setPoOptions([]);
      })
      .finally(() => {
        if (!cancelled) setPoLoading(false);
      });
    // Ignore a slower, older response once a newer search has started
    return () => {
      cancelled = true;
    };
  }, [debouncedPo, mode]);

  const fetchList = useCallback(
    (q: Query, page: number, limit: number) => {
      dispatch(getListofCompletedPo({ wise: q.wise, data: q.data, status: q.status, page, limit }));
    },
    [dispatch]
  );

  const handleSearch = (poOverride?: string) => {
    let q: Query;
    if (mode === "powise") {
      const value = (poOverride ?? po).trim();
      if (!value || value === PO_PREFIX) {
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
      const statusText = STATUS_OPTIONS.find((o) => o.value === status)?.label ?? "All";
      q = {
        wise: "datewise",
        data: `${from}-${to}`,
        status,
        label: `${dayjs(date.from).format("DD MMM YYYY")} – ${dayjs(date.to).format("DD MMM YYYY")} · ${statusText}`,
      };
      dispatch(setDateRange(q.data as any));
    }
    setQuery(q);
    setCurrentPage(1);
    fetchList(q, 1, pageSize);
  };

  const handleReset = () => {
    setPo(PO_PREFIX);
    setPoOptions([]);
    setDate({ from: null, to: null });
    setStatus("ALL");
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

  const handleDownloadPdf = useCallback(
    (row: any) => {
      const id = row?.po_transaction_code;
      if (!id) return;
      setPrintingId(id);
      dispatch(poPrint({ id }))
        .then((res: any) => {
          if (res.meta?.requestStatus === "rejected") showToast(res.payload?.message || "Failed to download PO", "error");
        })
        .finally(() => setPrintingId(null));
    },
    [dispatch]
  );

  const columnDefs = useMemo<ColDef[]>(
    () => [
      {
        headerName: "#",
        valueGetter: (p: any) => (serverPage - 1) * serverLimit + (p.node?.rowIndex ?? 0) + 1,
        width: 70,
        maxWidth: 70,
        sortable: false,
      },
      {
        headerName: "PO Number",
        field: "po_transaction_code",
        minWidth: 170,
        cellClass: "font-mono font-[500] text-slate-700",
        ...leftAlignedColumn,
      },
      { headerName: "Created At", field: "po_reg_date", minWidth: 120, ...leftAlignedColumn },
      {
        headerName: "Status",
        field: "po_status",
        minWidth: 120,
        cellRenderer: StatusChipCellRenderer,
        ...leftAlignedColumn,
      },
      { headerName: "Vendor Id", field: "vendor_id", minWidth: 110, ...leftAlignedColumn },
      { headerName: "Vendor Name", field: "vendor_name", flex: 1, minWidth: 200, tooltipField: "vendor_name", ...leftAlignedColumn },
      { headerName: "Part Code", field: "Item_code", minWidth: 120, ...leftAlignedColumn },
      { headerName: "Component Name", field: "item_name", flex: 1, minWidth: 200, tooltipField: "item_name", ...leftAlignedColumn },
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
      { headerName: "Created By", field: "po_reg_by", minWidth: 140, ...leftAlignedColumn },
      {
        headerName: "PDF",
        colId: "actions",
        pinned: "right",
        sortable: false,
        width: 80,
        maxWidth: 80,
        cellRenderer: (params: ICellRendererParams) => {
          const busy = printingId === params.data?.po_transaction_code;
          return (
            <div className="flex items-center h-full">
              <Tooltip title="Download PO PDF">
                <span>
                  <IconButton size="small" color="error" disabled={Boolean(printingId)} onClick={() => handleDownloadPdf(params.data)}>
                    {busy ? <CircularProgress size={16} /> : <PictureAsPdfOutlinedIcon fontSize="small" />}
                  </IconButton>
                </span>
              </Tooltip>
            </div>
          );
        },
      },
    ],
    [serverPage, serverLimit, printingId, handleDownloadPdf]
  );

  const defaultColDef = useMemo<ColDef>(() => ({ filter: false, sortable: true, suppressHeaderMenuButton: true }), []);

 

  const canSearch = mode === "powise" ? Boolean(po.trim()) && po.trim() !== PO_PREFIX : Boolean(date.from && date.to);

  return (
    <div className="flex bg-white h-[calc(100vh-100px)] overflow-hidden">
      {/* Filter panel */}
      <aside className={`shrink-0 flex flex-col border-r border-neutral-200 transition-all duration-200 overflow-hidden ${collapsed ? "w-0 border-r-0" : "w-[340px]"}`}>
        <div className="h-[64px] shrink-0 flex items-center justify-between gap-[12px] px-[16px] border-b border-neutral-200 bg-neutral-50">
          <div className="flex items-center gap-[12px] min-w-0">
            <div className="h-[36px] w-[36px] shrink-0 rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <TaskAltIcon fontSize="small" />
            </div>
            <div className="min-w-0">
              <Typography component="h1" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
                PO Status
              </Typography>
              <Typography fontSize={12} className="text-slate-500 truncate">
                Find purchase orders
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
            <Typography fontSize={12} fontWeight={600} className="text-slate-500 uppercase tracking-wide">
              Search by
            </Typography>
            <ToggleButtonGroup fullWidth size="small" exclusive color="primary" value={mode} onChange={(_, v: SearchMode | null) => v && setMode(v)}>
              <ToggleButton value="datewise" sx={{ textTransform: "none", gap: 1 }}>
                <DateRangeIcon fontSize="small" /> Date range
              </ToggleButton>
              <ToggleButton value="powise" sx={{ textTransform: "none", gap: 1 }}>
                <TagIcon fontSize="small" /> PO number
              </ToggleButton>
            </ToggleButtonGroup>
          </div>

          {mode === "datewise" ? (
            <div className="flex flex-col gap-[6px]">
              <Typography fontSize={13} fontWeight={500} className="text-slate-600">
                PO created between
              </Typography>
              <RangeSelect
                value={date}
                onChange={setDate}
                disabledDate={(current) => (current ? current > dayjs().endOf("day") : false)}
                format="DD/MM/YYYY"
                presets={rangePresets}
                placeholder={["Start date", "End date"]}
              />
              <Typography fontSize={12} className="text-slate-400">
                Use the presets in the picker for quick ranges.
              </Typography>
              <TextField select size="small" label="Status" value={status} onChange={(e) => setStatus(e.target.value as PoStatus)} sx={{ mt: 1.5 }}>
                {STATUS_OPTIONS.map((o) => (
                  <MenuItem key={o.value} value={o.value}>
                    {o.label}
                  </MenuItem>
                ))}
              </TextField>
            </div>
          ) : (
            <Autocomplete
              freeSolo
              options={poOptions}
              filterOptions={(x) => x}
              loading={poLoading}
              inputValue={po}
              onInputChange={(_, value, reason) => {
                if (reason === "reset") return;
                selectedPoRef.current = null;
                setPo(reason === "clear" ? PO_PREFIX : value);
              }}
              onChange={(_, value, reason) => {
                // Typed text + Enter is handled by the form submit; only search here when a suggestion is picked
                if (reason === "selectOption" && typeof value === "string" && value.trim()) {
                  selectedPoRef.current = value.trim();
                  setPo(value);
                  handleSearch(value);
                }
              }}
              noOptionsText={po.trim() === PO_PREFIX ? "Type a PO number" : "No matching PO"}
              renderInput={(params) => (
                <TextField
                  {...params}
                  label="PO Number"
                  placeholder={`e.g. ${PO_PREFIX}0029`}
                  autoFocus
                  helperText="Type a number (e.g. 029) or full PO number"
                  InputProps={{
                    ...params.InputProps,
                    startAdornment: (
                      <InputAdornment position="start">
                        <TagIcon fontSize="small" />
                      </InputAdornment>
                    ),
                    endAdornment: (
                      <>
                        {poLoading ? <CircularProgress color="inherit" size={16} /> : null}
                        {params.InputProps.endAdornment}
                      </>
                    ),
                  }}
                />
              )}
            />
          )}

          {/* hidden submit so Enter works from any field */}
          <button type="submit" hidden />
        </form>

        <div className="h-[60px] shrink-0 flex items-center justify-end gap-[8px] px-[16px] border-t border-neutral-200 bg-neutral-50">
          <Button variant="text" onClick={handleReset} disabled={loading || !canSearch}>
            Reset
          </Button>
          <LoadingButton variant="contained" loading={loading} loadingPosition="start" startIcon={<SearchIcon fontSize="small" />} onClick={() => handleSearch()}>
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
                <Typography fontSize={16} fontWeight={600} className="text-slate-700">
                  Results
                </Typography>
                {query && (
                  <Typography fontSize={12} className="text-slate-500">
                    {`${totalRecords.toLocaleString()} records`}
                  </Typography>
                )}
              </div>
              {query ? (
                <Chip size="small" variant="outlined" label={query.label} icon={query.wise === "datewise" ? <DateRangeIcon /> : <TagIcon />} sx={{ mt: 0.25, height: 22, fontSize: 12 }} />
              ) : (
                <Typography fontSize={12} className="text-slate-400">
                  No search run yet
                </Typography>
              )}
            </div>
          </div>

        </div>

        <div className="ag-theme-quartz flex-1 min-h-0">
          <AgGridReact
            ref={gridRef}
            loadingOverlayComponent={CustomLoadingOverlay}
            loading={loading}
            overlayNoRowsTemplate={query ? OverlayNoRowsTemplate : EMPTY_STATE_HTML}
            suppressCellFocus={true}
            rowData={rows}
            columnDefs={columnDefs}
            defaultColDef={defaultColDef}
            tooltipShowDelay={300}
            enableCellTextSelection={true}
          />
        </div>

        {query && rows.length > 0 && (
          <div className="shrink-0 border-t border-neutral-200">
            <CustomPagination
              currentPage={serverPage}
              totalPages={totalPages}
              totalRecords={totalRecords}
              onPageChange={handlePageChange}
              pageSize={serverLimit}
              onPageSizeChange={handlePageSizeChange}
            />
          </div>
        )}
      </section>
    </div>
  );
};

export default CompletedPO;
