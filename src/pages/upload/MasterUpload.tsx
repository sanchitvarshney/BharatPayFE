import React, { useRef, useState } from "react";
import * as XLSX from "xlsx";
import { Button, Chip, IconButton, LinearProgress, Paper, Table, TableBody, TableCell, TableContainer, TableHead, TableRow, Tooltip, Typography } from "@mui/material";
import { LoadingButton } from "@mui/lab";
import CloudUploadIcon from "@mui/icons-material/CloudUpload";
import DownloadIcon from "@mui/icons-material/Download";
import ErrorOutlineIcon from "@mui/icons-material/ErrorOutline";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import CloseIcon from "@mui/icons-material/Close";
import SpeakerIcon from "@mui/icons-material/Speaker";
import PointOfSaleIcon from "@mui/icons-material/PointOfSale";
import TableChartOutlinedIcon from "@mui/icons-material/TableChartOutlined";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { uploadMasterData } from "@/features/upload/uploadSlice";
import { showToast } from "@/utils/toasterContext";
import { getApiMessage } from "@/utils/getApiMessage";
import SelectDevice, { DeviceType } from "@/components/reusable/SelectSku";

type PreviewRow = Record<string, unknown>;

type DeviceTypeOption = "soundBox" | "swipeMachine";

interface DeviceTypeConfig {
  label: string;
  /** Columns the uploaded file must contain for this device type. */
  columns: string[];
  /** Example data row used in the downloadable template. */
  sampleRow: string[];
  /** File name for the downloaded template. */
  templateFile: string;
  /** Human-readable summary of the required columns. */
  hint: string;
  /** Whether a specific device model must also be selected. */
  requiresModel: boolean;
  icon: React.ReactNode;
}

const DEVICE_TYPE_CONFIG: Record<DeviceTypeOption, DeviceTypeConfig> = {
  soundBox: {
    label: "Soundbox",
    columns: ["serial", "imei", "manufacturingMonth", "manufacturingYear"],
    sampleRow: ["SN001", "352099001761481", "January", "2024"],
    templateFile: "soundbox_master_upload_template.xlsx",
    hint: "serial, IMEI, manufacturing month & year",
    requiresModel: true,
    icon: <SpeakerIcon fontSize="small" />,
  },
  swipeMachine: {
    label: "Swipe Machine",
    columns: ["serial", "date"],
    sampleRow: ["SN001", "2024-01-15"],
    templateFile: "swipe_master_upload_template.xlsx",
    hint: "serial & date",
    requiresModel: false,
    icon: <PointOfSaleIcon fontSize="small" />,
  },
};

const PREVIEW_LIMIT = 100;
const ACCEPTED_EXT = ["xls", "xlsx", "csv"];

const DEVICE_TYPE_OPTIONS = (Object.keys(DEVICE_TYPE_CONFIG) as DeviceTypeOption[]).map((value) => ({ value, ...DEVICE_TYPE_CONFIG[value] }));

type RowStats = { emptySerial: number; duplicateSerial: number };

const formatSize = (bytes: number) => (bytes < 1024 * 1024 ? `${(bytes / 1024).toFixed(1)} KB` : `${(bytes / (1024 * 1024)).toFixed(1)} MB`);

const Step: React.FC<{ n: number; title: string; done?: boolean; disabled?: boolean; children: React.ReactNode }> = ({ n, title, done, disabled, children }) => (
  <div className={`flex gap-[12px] ${disabled ? "opacity-50 pointer-events-none" : ""}`}>
    <div className="flex flex-col items-center">
      <div className={`h-[24px] w-[24px] shrink-0 rounded-full flex items-center justify-center text-[12px] font-[600] ${done ? "bg-cyan-700 text-white" : "bg-neutral-200 text-slate-600"}`}>{done ? <CheckCircleIcon sx={{ fontSize: 16 }} /> : n}</div>
      <div className="flex-1 w-px bg-neutral-200 mt-[6px]" />
    </div>
    <div className="flex-1 min-w-0 pb-[20px]">
      <Typography fontSize={13} fontWeight={600} className="text-slate-700 mb-[10px]">
        {title}
      </Typography>
      {children}
    </div>
  </div>
);

const MasterUpload: React.FC = () => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dispatch = useAppDispatch();
  const { masterUploadLoading } = useAppSelector((state) => state.upload);

  const [deviceType, setDeviceType] = useState<DeviceTypeOption | "">("");
  const [selectedDevice, setSelectedDevice] = useState<DeviceType | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [previewRows, setPreviewRows] = useState<PreviewRow[]>([]);
  const [columns, setColumns] = useState<string[]>([]);
  const [totalRows, setTotalRows] = useState(0);
  const [rowStats, setRowStats] = useState<RowStats>({ emptySerial: 0, duplicateSerial: 0 });
  const [isParsing, setIsParsing] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  const config = deviceType ? DEVICE_TYPE_CONFIG[deviceType] : null;
  const expectedColumns = config?.columns ?? [];

  const resetPreview = () => {
    setPreviewRows([]);
    setColumns([]);
    setTotalRows(0);
    setRowStats({ emptySerial: 0, duplicateSerial: 0 });
  };

  const parseFile = (f: File) => {
    setIsParsing(true);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target?.result as ArrayBuffer);
        const wb = XLSX.read(data, { type: "array", dense: true });
        const ws = wb.Sheets[wb.SheetNames[0]];
        const rows: PreviewRow[] = XLSX.utils.sheet_to_json(ws, { defval: "" });

        if (!rows.length) {
          showToast("File is empty or has no data rows.", "error");
          resetPreview();
        } else {
          const cols = Object.keys(rows[0]);
          setColumns(cols);
          setTotalRows(rows.length);
          setPreviewRows(rows.slice(0, PREVIEW_LIMIT));

          // Data-quality checks on the serial column across all rows
          const serialKey = cols.find((c) => c.toLowerCase() === "serial");
          if (serialKey) {
            const seen = new Set<string>();
            let emptySerial = 0;
            let duplicateSerial = 0;
            rows.forEach((r) => {
              const s = String(r[serialKey] ?? "").trim();
              if (!s) emptySerial++;
              else if (seen.has(s)) duplicateSerial++;
              else seen.add(s);
            });
            setRowStats({ emptySerial, duplicateSerial });
          }
        }
      } catch {
        showToast("Failed to parse the file. Please check the format.", "error");
        resetPreview();
      } finally {
        setIsParsing(false);
      }
    };
    reader.onerror = () => setIsParsing(false);
    // Defer so the progress bar renders before the (blocking) parse starts
    setTimeout(() => reader.readAsArrayBuffer(f), 0);
  };

  const acceptFile = (selected?: File | null) => {
    resetPreview();
    if (!selected) {
      setFile(null);
      return;
    }
    const ext = selected.name.split(".").pop()?.toLowerCase();
    if (!ext || !ACCEPTED_EXT.includes(ext)) {
      showToast("Only .csv, .xlsx or .xls files are accepted.", "error");
      setFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }
    setFile(selected);
    parseFile(selected);
  };

  const handleClear = () => {
    setFile(null);
    resetPreview();
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDeviceTypeChange = (val: DeviceTypeOption) => {
    if (val === deviceType) return;
    setDeviceType(val);
    setSelectedDevice(null);
    handleClear();
  };

  const handleDeviceChange = (val: DeviceType | null) => {
    setSelectedDevice(val);
    handleClear();
  };

  const handleDownloadTemplate = () => {
    if (!config) return;
    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.aoa_to_sheet([config.columns, config.sampleRow]);
    XLSX.utils.book_append_sheet(wb, ws, "Template");
    XLSX.writeFile(wb, config.templateFile);
  };

  const handleSubmit = async () => {
    if (!file || !deviceType || !config) return;
    if (config.requiresModel && !selectedDevice) return;
    const formData = new FormData();
    formData.append("file", file);
    formData.append("deviceType", deviceType);
    if (selectedDevice) {
      formData.append("deviceId", selectedDevice.id);
      formData.append("deviceName", selectedDevice.text);
    }

    const res = await dispatch(uploadMasterData({ formData, isSwipe: deviceType === "swipeMachine" }));
    if (!uploadMasterData.fulfilled.match(res)) return;
    const { success, message } = res.payload.data;
    if (success) {
      showToast(getApiMessage(message, "Uploaded successfully"), "success");
      handleClear();
    } else {
      showToast(getApiMessage(message, "Upload failed"), "error");
    }
  };

  const normalizedColumns = columns.map((c) => c.toLowerCase());
  const missingCols = file && config ? expectedColumns.filter((col) => !normalizedColumns.includes(col.toLowerCase())) : [];
  const isExpectedColumn = (col: string) => expectedColumns.some((c) => c.toLowerCase() === col.toLowerCase());
  const extraCols = columns.filter((col) => !isExpectedColumn(col));

  const modelDone = !!config && (!config.requiresModel || !!selectedDevice);
  const showUpload = modelDone;
  const fileReady = !!file && previewRows.length > 0 && !isParsing && missingCols.length === 0;
  const isSubmitDisabled = !fileReady || masterUploadLoading || !showUpload;
  const hasWarnings = rowStats.emptySerial > 0 || rowStats.duplicateSerial > 0;

  return (
    <div className="h-[calc(100vh-50px)] grid grid-cols-1 lg:grid-cols-[420px_1fr] bg-white overflow-y-auto lg:overflow-hidden">
      {/* Left: steps */}
      <div className="flex flex-col lg:h-full min-h-0 border-b lg:border-b-0 lg:border-r border-neutral-300">
        <div className="h-[64px] shrink-0 flex items-center gap-[12px] px-[20px] border-b border-neutral-200 bg-neutral-50">
          <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
            <CloudUploadIcon fontSize="small" />
          </div>
          <div>
            <Typography component="h1" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
              Master Upload
            </Typography>
            <Typography fontSize={12} className="text-slate-500">
              Bulk upload device master data
            </Typography>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-[20px] pt-[20px]">
          {/* Step 1 */}
          <Step n={1} title="Select device type" done={!!config}>
            <div className="grid grid-cols-2 gap-[10px] mt-4">
              {DEVICE_TYPE_OPTIONS.map((opt) => {
                const active = deviceType === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => handleDeviceTypeChange(opt.value)}
                    className={`text-left rounded-md border px-[12px] py-[10px] transition-colors ${active ? "border-cyan-600 bg-cyan-50 ring-1 ring-cyan-600" : "border-neutral-300 hover:border-cyan-400 hover:bg-neutral-50"}`}
                  >
                    <div className={`flex items-center gap-[8px] ${active ? "text-cyan-800" : "text-slate-700"}`}>
                      {opt.icon}
                      <span className="text-[14px] font-[600]">{opt.label}</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-[4px] leading-snug">{opt.hint}</p>
                  </button>
                );
              })}
            </div>
          </Step>

          {/* Step 2 */}
          {config?.requiresModel && (
            <Step n={2} title="Select device model" done={!!selectedDevice}>
<div className="mt-4">
                <SelectDevice value={selectedDevice} onChange={handleDeviceChange} label="Search & select device" size="small" quaryValue="soundBox"  />
</div>            </Step>
          )}

          {/* Step 3 */}
          <Step n={config?.requiresModel ? 3 : 2} title="Upload file" done={fileReady} disabled={!showUpload}>
            <div className="flex flex-col gap-[12px] mt-4">
              <div className="flex items-center justify-between gap-[8px] rounded-md bg-neutral-50 border border-neutral-200 px-[12px] py-[8px]">
                <div className="min-w-0">
                  <p className="text-[12px] text-slate-500">Required columns</p>
                  <div className="flex flex-wrap gap-[4px] mt-[4px]">
                    {expectedColumns.length ? (
                      expectedColumns.map((c) => <Chip key={c} label={c} size="small" variant="outlined" sx={{ height: 22, fontSize: 11 }} />)
                    ) : (
                      <span className="text-[12px] text-slate-400">Select a device type</span>
                    )}
                  </div>
                </div>
                <Tooltip title="Download template">
                  <span>
                    <IconButton size="small" color="primary" onClick={handleDownloadTemplate} disabled={!config}>
                      <DownloadIcon fontSize="small" />
                    </IconButton>
                  </span>
                </Tooltip>
              </div>

              <input ref={fileInputRef} hidden type="file" accept=".xls,.xlsx,.csv" onChange={(e) => acceptFile(e.target.files?.[0])} />

              {file ? (
                <div className={`flex items-center gap-[10px] rounded-md border px-[12px] py-[10px] ${missingCols.length ? "border-red-300 bg-red-50" : "border-neutral-300"}`}>
                  <InsertDriveFileOutlinedIcon className={missingCols.length ? "text-red-500" : "text-cyan-700"} />
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-[500] text-slate-700 truncate">{file.name}</p>
                    <p className="text-[12px] text-slate-500">
                      {formatSize(file.size)}
                      {totalRows > 0 && ` · ${totalRows.toLocaleString()} rows`}
                    </p>
                  </div>
                  <Tooltip title="Remove file">
                    <IconButton size="small" onClick={handleClear} disabled={masterUploadLoading}>
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </div>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  onClick={() => fileInputRef.current?.click()}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOver(true);
                  }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    acceptFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`cursor-pointer rounded-md border-2 border-dashed px-[16px] py-[24px] flex flex-col items-center text-center gap-[6px] transition-colors ${dragOver ? "border-cyan-600 bg-cyan-50" : "border-neutral-300 hover:border-cyan-400 hover:bg-neutral-50"}`}
                >
                  <UploadFileIcon className="text-cyan-700" />
                  <p className="text-[14px] text-slate-700">
                    <span className="font-[600] text-cyan-700">Click to choose</span> or drag & drop
                  </p>
                  <p className="text-[12px] text-slate-500">.csv, .xlsx or .xls</p>
                </div>
              )}
            </div>
          </Step>
        </div>

        <div className="h-[60px] shrink-0 flex items-center justify-end gap-[10px] px-[20px] border-t border-neutral-200 bg-neutral-50">
          <Button variant="outlined" color="error" onClick={handleClear} disabled={!file || masterUploadLoading}>
            Clear
          </Button>
          <LoadingButton variant="contained" onClick={handleSubmit} loading={masterUploadLoading} loadingPosition="start" disabled={isSubmitDisabled} startIcon={<CloudUploadIcon fontSize="small" />}>
            {fileReady ? `Upload ${totalRows.toLocaleString()} rows` : "Upload"}
          </LoadingButton>
        </div>
      </div>

      {/* Right: preview */}
      <div className="flex flex-col h-[600px] lg:h-full min-h-0">
        <div className="h-[64px] shrink-0 flex items-center justify-between gap-[12px] px-[16px] border-b border-neutral-200 bg-neutral-50">
          <div className="flex items-baseline gap-[8px] min-w-0">
            <Typography fontSize={16} fontWeight={600} className="text-slate-700">
              Preview
            </Typography>
            {previewRows.length > 0 && (
              <Typography fontSize={12} className="text-slate-500 truncate">
                {totalRows > previewRows.length ? `First ${previewRows.length} of ` : ""}
                {totalRows.toLocaleString()} rows · {columns.length} columns
                {extraCols.length > 0 ? ` · ${extraCols.length} ignored` : ""}
              </Typography>
            )}
          </div>
          {fileReady && !hasWarnings && <Chip size="small" color="success" variant="outlined" icon={<CheckCircleIcon />} label="Ready to upload" />}
        </div>
        {isParsing && <LinearProgress sx={{ height: 2 }} />}

        <div className="flex-1 min-h-0 flex flex-col gap-[12px] p-[16px]">
          {/* Validation messages */}
          {missingCols.length > 0 && (
            <div className="flex flex-wrap items-center gap-[8px] rounded-md border border-red-200 bg-red-50 px-[12px] py-[10px]">
              <ErrorOutlineIcon fontSize="small" className="text-red-600" />
              <span className="text-[13px] font-[600] text-red-700">Missing required columns:</span>
              {missingCols.map((col) => (
                <Chip key={col} label={col} color="error" size="small" variant="outlined" />
              ))}
              <Button size="small" startIcon={<DownloadIcon fontSize="small" />} onClick={handleDownloadTemplate} sx={{ ml: "auto", textTransform: "none" }}>
                Get template
              </Button>
            </div>
          )}
          {!missingCols.length && hasWarnings && (
            <div className="flex flex-wrap items-center gap-[8px] rounded-md border border-amber-200 bg-amber-50 px-[12px] py-[10px] text-[13px] text-amber-900">
              <WarningAmberIcon fontSize="small" className="text-amber-600" />
              <span className="font-[600]">Check your data:</span>
              {rowStats.emptySerial > 0 && <span>{rowStats.emptySerial.toLocaleString()} row(s) with empty serial</span>}
              {rowStats.emptySerial > 0 && rowStats.duplicateSerial > 0 && <span>·</span>}
              {rowStats.duplicateSerial > 0 && <span>{rowStats.duplicateSerial.toLocaleString()} duplicate serial(s)</span>}
            </div>
          )}

          {previewRows.length > 0 && !isParsing ? (
            <TableContainer component={Paper} variant="outlined" sx={{ flex: 1, minHeight: 0 }}>
              <Table size="small" stickyHeader>
                <TableHead>
                  <TableRow>
                    <TableCell sx={{ fontWeight: 700, bgcolor: "#f9fafb", color: "text.secondary", width: 56 }}>#</TableCell>
                    {columns.map((col) => {
                      const isExpected = isExpectedColumn(col);
                      return (
                        <TableCell
                          key={col}
                          title={isExpected ? undefined : "Not a required column — ignored on upload"}
                          sx={{ fontWeight: 700, bgcolor: "#f9fafb", color: isExpected ? "primary.main" : "text.disabled", whiteSpace: "nowrap", fontSize: 12, letterSpacing: 0.3 }}
                        >
                          {col}
                          {!isExpected && <span className="ml-[4px] text-[10px] font-[500]">(ignored)</span>}
                        </TableCell>
                      );
                    })}
                  </TableRow>
                </TableHead>
                <TableBody>
                  {previewRows.map((row, idx) => (
                    <TableRow key={idx} hover>
                      <TableCell sx={{ color: "text.disabled", fontSize: 11 }}>{idx + 1}</TableCell>
                      {columns.map((col) => {
                        const value = String(row[col] ?? "");
                        const expected = isExpectedColumn(col);
                        return (
                          <TableCell key={col} sx={{ whiteSpace: "nowrap", color: expected ? "text.primary" : "text.disabled", bgcolor: expected && !value ? "#fff7ed" : undefined }}>
                            {value || (expected ? <span className="text-amber-600 text-[11px]">empty</span> : "")}
                          </TableCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          ) : (
            !isParsing && (
              <div className="flex-1 flex flex-col items-center justify-center gap-[10px] rounded-lg border border-dashed border-neutral-300 text-center px-[16px]">
                <TableChartOutlinedIcon sx={{ fontSize: 48 }} className="text-neutral-300" />
                <Typography fontSize={14} fontWeight={500} className="text-slate-600">
                  {!config ? "Select a device type to get started" : !showUpload ? "Select a device model" : "Choose a file to preview before uploading"}
                </Typography>
                <Typography fontSize={12} className="text-slate-400">
                  The first {PREVIEW_LIMIT} rows will be shown here so you can verify the data.
                </Typography>
              </div>
            )
          )}
        </div>
      </div>
    </div>
  );
};

export default MasterUpload;
