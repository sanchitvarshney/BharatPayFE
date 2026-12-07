import React, { useCallback, useMemo, useRef, useState } from "react";
import { AgGridReact } from "ag-grid-react";
import { CellClassParams, ColDef, ValueSetterParams } from "ag-grid-community";
import { Button, Chip, Divider, IconButton, InputAdornment, Skeleton, TextField, Tooltip, Typography } from "@mui/material";
import { LoadingButton } from "@mui/lab";
import SearchIcon from "@mui/icons-material/Search";
import CloseIcon from "@mui/icons-material/Close";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import DoneAllIcon from "@mui/icons-material/DoneAll";
import RestartAltIcon from "@mui/icons-material/RestartAlt";
import dayjs from "dayjs";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import axiosInstance from "@/api/axiosInstance";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { uploadMinInvoice } from "@/features/procurement/poSlices";
import { showToast } from "@/utils/toasterContext";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import AntLocationSelectAcordinttoModule from "@/components/reusable/antSelecters/AntLocationSelectAcordinttoModule";
import { leftAlignedColumn, rightAlignedColumn } from "@/utils/agGridAlignUtils";

type GpItem = {
  componentKey: string;
  partCode: string;
  componentName: string;
  uom: string;
  gpQty: number;
  returnedQty: number;
  pendingQty: number;
  rate: number;
  remark: string;
};

type GpDetails = {
  gatePassNo: string;
  gatePassType: string;
  fromLocation: string;
  createdAt: string;
  createdBy: string;
  party: { name: string; mobile: string; email: string; address: string; narration: string };
  items: GpItem[];
};

type Row = GpItem & { rowId: string; receiveQty: number | null; returnRemark: string };

const SUBMIT_ENDPOINT = "/gpdc/gpMIN";
const REMARK_MAX = 200;
const ATTACHMENT_MAX_BYTES = 4 * 1024 * 1024;

const EMPTY_STATE_HTML = `<div style="display:flex;flex-direction:column;align-items:center;gap:6px;color:#64748b">
  <span style="font-size:15px;font-weight:600;color:#334155">No gate pass loaded</span>
  <span style="font-size:13px">Enter a gate pass number above and press Search.</span>
</div>`;

const money = (n: number) => n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const apiMessage = (m: any) => (typeof m === "object" ? m?.msg : m);

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-500 mb-[8px]">{children}</p>
);

const DetailRow: React.FC<{ label: string; value: React.ReactNode; loading?: boolean; stacked?: boolean }> = ({ label, value, loading, stacked }) => (
  <div className={stacked ? "flex flex-col gap-[2px]" : "flex justify-between items-start gap-[12px]"}>
    <span className="text-[13px] text-slate-500 shrink-0">{label}</span>
    {loading ? (
      <Skeleton variant="text" width={stacked ? "100%" : 120} />
    ) : (
      <span className={`text-[13px] font-medium text-slate-800 break-words ${stacked ? "" : "text-right"}`}>{value || "-"}</span>
    )}
  </div>
);

const GatePassMIN: React.FC = () => {
  const gridRef = useRef<AgGridReact<Row>>(null);
  const [gpNumber, setGpNumber] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [details, setDetails] = useState<GpDetails | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [location, setLocation] = useState<{ label: string; value: string } | null>(null);
  const [invoiceNo, setInvoiceNo] = useState("");
  const [invoiceDate, setInvoiceDate] = useState("");
  const [attachment, setAttachment] = useState<{ name: string; url: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const dispatch = useAppDispatch();
  const { uploadMinInvoiceLoading } = useAppSelector((state) => state.po);

  const totals = useMemo(() => {
    const receiving = rows.filter((r) => Number(r.receiveQty) > 0);
    return {
      lines: receiving.length,
      qty: receiving.reduce((s, r) => s + Number(r.receiveQty), 0),
      value: receiving.reduce((s, r) => s + Number(r.receiveQty) * (Number(r.rate) || 0), 0),
      pending: rows.reduce((s, r) => s + (Number(r.pendingQty) || 0), 0),
    };
  }, [rows]);

  const resetForm = () => {
    setDetails(null);
    setRows([]);
    setLocation(null);
    setInvoiceNo("");
    setInvoiceDate("");
    setAttachment(null);
  };

  // Optional invoice/challan copy; uploaded first, its URL goes in the submit payload
  const handleAttachment = (file?: File) => {
    if (!file) return;
    if (file.size > ATTACHMENT_MAX_BYTES) {
      showToast("File must be 4 MB or smaller", "error");
      return;
    }
    dispatch(uploadMinInvoice({ files: file })).then((res: any) => {
      const url = res.payload?.data?.[0]?.url;
      if (res.payload?.success && url) {
        setAttachment({ name: file.name, url });
        showToast(res.payload?.message || "Attachment uploaded", "success");
      } else if (res.meta?.requestStatus === "fulfilled") {
        showToast(res.payload?.message || "Upload failed", "error");
      }
    });
  };

  const handleSearch = async () => {
    const gpTrn = gpNumber.trim();
    if (!gpTrn) {
      showToast("Please enter a gate pass number", "error");
      return;
    }
    setLoading(true);
    try {
      const { data } = await axiosInstance.get("/gpdc/gp-details/", { params: { gpTrn } });
      if (data?.success && data?.data) {
        const gp: GpDetails = data.data;
        setDetails(gp);
        setRows(
          (gp.items ?? []).map((it, i) => ({
            ...it,
            componentName: (it.componentName ?? "").trim(),
            rowId: `${it.componentKey}-${i}`,
            receiveQty: null,
            returnRemark: "",
          }))
        );
        if (!gp.items?.some((it) => Number(it.pendingQty) > 0)) showToast("Nothing is pending on this gate pass", "info");
      } else {
        resetForm();
        showToast(apiMessage(data?.message) || "Gate pass not found", "error");
      }
    } catch (error: any) {
      resetForm();
      showToast(apiMessage(error?.response?.data?.message) || "Failed to fetch gate pass", "error");
    } finally {
      setLoading(false);
    }
  };

  const fillAllPending = () => setRows((prev) => prev.map((r) => ({ ...r, receiveQty: Number(r.pendingQty) > 0 ? Number(r.pendingQty) : null })));
  const clearAllQty = () => setRows((prev) => prev.map((r) => ({ ...r, receiveQty: null })));

  // Receive qty is clamped to 0..pending; anything else is rejected with a toast
  const setReceiveQty = useCallback((p: ValueSetterParams<Row>) => {
    const raw = p.newValue;
    if (raw === null || raw === undefined || raw === "") {
      p.data.receiveQty = null;
    } else {
      const n = Number(raw);
      const max = Number(p.data.pendingQty) || 0;
      if (!Number.isFinite(n) || n < 0) {
        showToast("Enter a valid quantity", "error");
        return false;
      }
      if (n > max) {
        showToast(`Max receivable for ${p.data.partCode} is ${max}`, "error");
        return false;
      }
      p.data.receiveQty = n;
    }
    setRows((prev) => prev.map((r) => (r.rowId === p.data.rowId ? { ...p.data } : r)));
    return true;
  }, []);

  const columnDefs = useMemo<ColDef<Row>[]>(
    () => [
      { headerName: "#", valueGetter: (p) => (p.node?.rowIndex ?? 0) + 1, width: 60, maxWidth: 60, sortable: false },
      { headerName: "Part Code", field: "partCode", width: 110, cellClass: "font-mono font-[500]", ...leftAlignedColumn },
      {
        headerName: "Component",
        field: "componentName",
        flex: 2,
        minWidth: 240,
        wrapText: true,
        autoHeight: true,
        ...leftAlignedColumn,
      },
      { headerName: "UOM", field: "uom", width: 80, ...leftAlignedColumn },
      { headerName: "GP Qty", field: "gpQty", width: 95, ...rightAlignedColumn },
      { headerName: "Returned", field: "returnedQty", width: 100, ...rightAlignedColumn },
      {
        headerName: "Pending",
        field: "pendingQty",
        width: 100,
        cellClass: (p: CellClassParams<Row>) => (Number(p.value) > 0 ? "text-amber-700 font-[600]" : "text-slate-400"),
        ...rightAlignedColumn,
      },
      {
        headerName: "Receive Qty",
        field: "receiveQty",
        width: 130,
        editable: (p) => Number(p.data?.pendingQty) > 0,
        singleClickEdit: true,
        cellEditor: "agNumberCellEditor",
        cellEditorParams: { min: 0, precision: 3 },
        valueSetter: setReceiveQty,
        cellClass: (p: CellClassParams<Row>) => {
          if (!(Number(p.data?.pendingQty) > 0)) return "text-slate-400";
          const empty = p.value === null || p.value === undefined;
          return `!bg-cyan-50/70 cursor-text ${empty ? "text-slate-400 italic" : "font-[600] text-slate-800"}`;
        },
        valueFormatter: (p) => (Number(p.data?.pendingQty) > 0 ? (p.value ?? "Enter qty") : "—"),
        ...rightAlignedColumn,
      },
      { headerName: "Rate", field: "rate", width: 100, valueFormatter: (p) => money(Number(p.value) || 0), ...rightAlignedColumn },
      {
        headerName: "Value",
        colId: "value",
        width: 120,
        valueGetter: (p) => (Number(p.data?.receiveQty) || 0) * (Number(p.data?.rate) || 0),
        valueFormatter: (p) => (p.value ? money(p.value) : "—"),
        ...rightAlignedColumn,
      },
      {
        headerName: "Return Remark",
        field: "returnRemark",
        flex: 1.2,
        minWidth: 200,
        editable: (p) => Number(p.data?.receiveQty) > 0,
        singleClickEdit: true,
        cellEditor: "agTextCellEditor",
        cellEditorParams: { maxLength: REMARK_MAX },
        tooltipField: "returnRemark",
        cellClass: (p: CellClassParams<Row>) => {
          if (!(Number(p.data?.receiveQty) > 0)) return "text-slate-400";
          return `!bg-cyan-50/70 cursor-text ${p.value ? "text-slate-800" : "text-slate-400 italic"}`;
        },
        valueFormatter: (p) => (Number(p.data?.receiveQty) > 0 ? p.value || "Add remark (optional)" : "—"),
        valueSetter: (p) => {
          p.data.returnRemark = String(p.newValue ?? "").slice(0, REMARK_MAX);
          setRows((prev) => prev.map((r) => (r.rowId === p.data.rowId ? { ...p.data } : r)));
          return true;
        },
        ...leftAlignedColumn,
      },
      { headerName: "GP Remark", field: "remark", flex: 1, minWidth: 150, tooltipField: "remark", cellClass: "text-slate-500", ...leftAlignedColumn },
    ],
    [setReceiveQty]
  );

  const defaultColDef = useMemo<ColDef>(() => ({ sortable: false, filter: false, suppressHeaderMenuButton: true, resizable: true }), []);

  const handleSubmit = async () => {
    gridRef.current?.api?.stopEditing();
    if (!details) return;
    if (!location) {
      showToast("Please select a location", "error");
      return;
    }
    const receiving = rows.filter((r) => Number(r.receiveQty) > 0);
    if (!receiving.length) {
      showToast("Enter receive qty for at least one item", "error");
      return;
    }
    if (uploadMinInvoiceLoading) {
      showToast("Please wait for the attachment to finish uploading", "warning");
      return;
    }

    // Invoice fields are optional; they are sent empty when not filled
    const payload = {
      gp_trn: details.gatePassNo,
      location: location.value,
      component: receiving.map((r) => r.componentKey),
      qty: receiving.map((r) => Number(r.receiveQty)),
      remark: receiving.map((r) => r.returnRemark.trim()),
      invoice: invoiceNo.trim(),
      invoiceDate,
      invoiceAttachment: attachment ? [attachment.url] : [],
    };

    setSubmitting(true);
    try {
      const { data } = await axiosInstance.post(SUBMIT_ENDPOINT, payload);
      if (data?.success) {
        showToast(apiMessage(data?.message) || "MIN created", "success");
        setGpNumber("");
        resetForm();
      } else {
        showToast(apiMessage(data?.message) || "Failed to create MIN", "error");
      }
    } catch (error: any) {
      showToast(apiMessage(error?.response?.data?.message) || "Failed to create MIN", "error");
    } finally {
      setSubmitting(false);
    }
  };

  const party = details?.party;

  return (
    <div className="flex bg-white h-[calc(100vh-100px)]">
      {/* Items */}
      <div className="flex-1 min-w-0 flex flex-col bg-slate-50">
        <div className="px-[20px] py-[12px] bg-white border-b border-neutral-200 flex items-center justify-between gap-[12px] flex-wrap">
          <form
            className="flex items-center gap-[10px]"
            onSubmit={(e) => {
              e.preventDefault();
              handleSearch();
            }}
          >
            <TextField
              label="Gate Pass Number"
              placeholder="e.g. GP/26-27/0038"
              size="small"
              autoFocus
              value={gpNumber}
              onChange={(e) => setGpNumber(e.target.value.toUpperCase())}
              sx={{ width: 280 }}
              InputProps={{
                endAdornment: gpNumber ? (
                  <InputAdornment position="end">
                    <IconButton size="small" aria-label="Clear" onClick={() => setGpNumber("")}>
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : undefined,
              }}
            />
            <LoadingButton type="submit" variant="contained" disableElevation startIcon={<SearchIcon />} loading={loading} disabled={!gpNumber.trim()}>
              Search
            </LoadingButton>
          </form>

          {details && (
            <div className="flex items-center gap-[8px]">
              <Chip size="small" color="primary" variant="outlined" label={details.gatePassType} />
              <Typography fontSize={13} className="text-slate-500">
                {rows.length} items · {totals.pending} pending
              </Typography>
              <Tooltip title="Set every Receive Qty to its pending qty">
                <span>
                  <Button size="small" startIcon={<DoneAllIcon fontSize="small" />} onClick={fillAllPending} disabled={!totals.pending}>
                    Receive all
                  </Button>
                </span>
              </Tooltip>
              <Tooltip title="Clear all Receive Qty">
                <span>
                  <IconButton size="small" onClick={clearAllQty} disabled={!totals.lines}>
                    <RestartAltIcon fontSize="small" />
                  </IconButton>
                </span>
              </Tooltip>
            </div>
          )}
        </div>

        <div className="flex-1 min-h-0">
          <div className="ag-theme-quartz h-full bg-white">
            <AgGridReact<Row>
              ref={gridRef}
              rowData={rows}
              getRowId={(p) => p.data.rowId}
              columnDefs={columnDefs}
              defaultColDef={defaultColDef}
              overlayNoRowsTemplate={details ? OverlayNoRowsTemplate : EMPTY_STATE_HTML}
              stopEditingWhenCellsLoseFocus
              enterNavigatesVerticallyAfterEdit
              tooltipShowDelay={300}
              enableCellTextSelection
            />
          </div>
        </div>
      </div>

      {/* Gate pass details & submit */}
      <aside className="w-[360px] shrink-0 flex flex-col border-l border-neutral-300 bg-white">
        <div className="h-[49px] px-[20px] flex items-center justify-between border-b border-neutral-200">
          <Typography variant="subtitle1" fontWeight={700} className="text-slate-700">
            Gate Pass Detail
          </Typography>
          {details && <span className="font-mono text-[12px] font-[600] text-cyan-700">{details.gatePassNo}</span>}
        </div>

        <div className="flex-1 overflow-y-auto px-[20px] py-[16px] flex flex-col gap-[20px]">
          <section>
            <SectionTitle>Gate Pass</SectionTitle>
            <div className="flex flex-col gap-[8px]">
              <DetailRow label="Number" value={details?.gatePassNo} loading={loading} />
              <DetailRow label="Type" value={details?.gatePassType} loading={loading} />
              <DetailRow label="Created At" value={details?.createdAt} loading={loading} />
              <DetailRow label="Created By" value={details?.createdBy} loading={loading} />
            </div>
          </section>

          <Divider />

          <section>
            <SectionTitle>Party</SectionTitle>
            <div className="flex flex-col gap-[8px]">
              <DetailRow label="Name" value={party?.name} loading={loading} />
              <DetailRow label="Mobile" value={party?.mobile} loading={loading} />
              <DetailRow label="Email" value={party?.email} loading={loading} />
              <DetailRow label="Address" value={party?.address} loading={loading} stacked />
              <DetailRow label="Narration" value={party?.narration} loading={loading} stacked />
            </div>
          </section>

          <Divider />

          <section>
            <SectionTitle>Receive Into</SectionTitle>
            <div className="flex flex-col gap-[14px]">
              <AntLocationSelectAcordinttoModule endpoint="/transaction/rm-inward-location" onChange={setLocation} value={location} label="Select Location" />
            </div>
          </section>

          <Divider />

          <section>
            <SectionTitle>
              Invoice / Challan <span className="normal-case font-normal text-slate-400">(optional)</span>
            </SectionTitle>
            <div className="flex flex-col gap-[14px]">
              <TextField label="Invoice / Challan No." size="small" fullWidth value={invoiceNo} disabled={!details} onChange={(e) => setInvoiceNo(e.target.value)} />
              <LocalizationProvider dateAdapter={AdapterDayjs}>
                <DatePicker
                  label="Invoice Date"
                  format="DD-MM-YYYY"
                  disabled={!details}
                  value={invoiceDate ? dayjs(invoiceDate) : null}
                  onChange={(v) => setInvoiceDate(v && v.isValid() ? v.format("YYYY-MM-DD") : "")}
                  maxDate={dayjs()}
                  slotProps={{
                    textField: { size: "small", fullWidth: true },
                    field: { clearable: true },
                    openPickerButton: { size: "small", edge: "end" },
                    openPickerIcon: { fontSize: "small" },
                  }}
                />
              </LocalizationProvider>

              <input
                ref={fileInputRef}
                type="file"
                hidden
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={(e) => {
                  handleAttachment(e.target.files?.[0]);
                  e.target.value = "";
                }}
              />
              {attachment ? (
                <div className="flex items-center gap-[8px] rounded-md border border-green-200 bg-green-50 px-[10px] py-[6px]">
                  <AttachFileIcon fontSize="small" className="text-green-700" />
                  <a href={attachment.url} target="_blank" rel="noreferrer" className="flex-1 min-w-0 truncate text-[13px] text-green-800 hover:underline" title={attachment.name}>
                    {attachment.name}
                  </a>
                  <Tooltip title="Remove attachment">
                    <IconButton size="small" onClick={() => setAttachment(null)}>
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </div>
              ) : (
                <LoadingButton
                  variant="outlined"
                  color="success"
                  startIcon={<UploadFileIcon />}
                  loading={uploadMinInvoiceLoading}
                  loadingPosition="start"
                  disabled={!details}
                  onClick={() => fileInputRef.current?.click()}
                >
                  Upload attachment
                </LoadingButton>
              )}
              <Typography fontSize={11} className="text-slate-400 -mt-[8px]">
                PDF, JPG or PNG · max 4 MB
              </Typography>
            </div>
          </section>
        </div>

        <div className="px-[20px] py-[14px] border-t border-neutral-200 bg-slate-50 flex flex-col gap-[10px]">
          <div className="flex flex-col gap-[4px]">
            <div className="flex justify-between text-[13px]">
              <span className="text-slate-500">Items receiving</span>
              <span className="font-[600] text-slate-800">
                {totals.lines} / {rows.length}
              </span>
            </div>
            <div className="flex justify-between text-[13px]">
              <span className="text-slate-500">Total qty</span>
              <span className="font-[600] text-slate-800">{totals.qty}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-[13px] font-semibold text-slate-600">Total value</span>
              <span className="text-[18px] font-bold text-slate-900">{money(totals.value)}</span>
            </div>
          </div>
          <LoadingButton variant="contained" disableElevation fullWidth loading={submitting} onClick={handleSubmit} disabled={!details || !totals.lines || uploadMinInvoiceLoading}>
            Submit
          </LoadingButton>
        </div>
      </aside>
    </div>
  );
};

export default GatePassMIN;
