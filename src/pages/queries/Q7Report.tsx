import React, { useCallback, useRef, useState } from "react";
import { DatePicker } from "antd";
import dayjs, { Dayjs } from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import {
  getPackagingFeedbackReport,
  PackagingFeedbackParams,
} from "@/features/Dispatch/DispatchSlice";
import Q7ReportTable, { Q7TableHandle } from "@/table/query/Q7ReportTable";
import { AgGridReact } from "@ag-grid-community/react";
import { Button, MenuItem, Select, TextField } from "@mui/material";
import LoadingButton from "@mui/lab/LoadingButton";
import SearchIcon from "@mui/icons-material/Search";
import { showToast } from "@/utils/toasterContext";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import { Icons } from "@/components/icons";
import { rangePresets } from "@/utils/rangePresets";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";

dayjs.extend(customParseFormat);
const { RangePicker } = DatePicker;

const Q7Report: React.FC = () => {
  const [searchType, setSearchType] = useState<"DATE" | "TYPE" | "SERIAL">("DATE");
  const [date, setDate] = useState<{ from: Dayjs | null; to: Dayjs | null }>({ from: null, to: null });
  const [serial, setSerial] = useState("");
  const [status, setStatus] = useState<"" | "PASS" | "FAIL">("");
  const [type, setType] = useState<"" | "SWIPE" | "SOUND">("");

  const gridRef = useRef<AgGridReact<any>>(null);
  const tableRef = useRef<Q7TableHandle>(null);
  const dispatch = useAppDispatch();
  const { packagingFeedbackLoading, packagingFeedbackList } = useAppSelector(
    (state) => state.dispatch
  );

  const handleDateChange = (range: [Dayjs | null, Dayjs | null] | null) => {
    if (range) setDate({ from: range[0], to: range[1] });
    else setDate({ from: null, to: null });
  };

  const onBtExport = useCallback(() => {
    tableRef.current?.exportExcel();
  }, []);

  const handleSearch = () => {
    if (searchType === "SERIAL") {
      if (!serial.trim()) {
        showToast("Please enter a serial number", "error");
        return;
      }
      dispatch(getPackagingFeedbackReport({ searchType: "SERIAL", serial: serial.trim() }));
    } else if (searchType === "TYPE") {
      if (!date.from || !date.to) {
        showToast("Please select a date range", "error");
        return;
      }
      const params: PackagingFeedbackParams = {
        searchType: "DATE",
        from: dayjs(date.from).format("YYYY-MM-DD"),
        to: dayjs(date.to).format("YYYY-MM-DD"),
      };
      if (type) params.type = type as "SWIPE" | "SOUND";
      dispatch(getPackagingFeedbackReport(params));
    } else {
      if (!date.from || !date.to) {
        showToast("Please select a date range", "error");
        return;
      }
      if (!status) {
        showToast("Please select a status", "error");
        return;
      }
      dispatch(getPackagingFeedbackReport({
        searchType: "DATE",
        from: dayjs(date.from).format("YYYY-MM-DD"),
        to: dayjs(date.to).format("YYYY-MM-DD"),
        status: status as "PASS" | "FAIL",
      }));
    }
  };

  const hasDate = !!date.from && !!date.to;
  const canSearch =
    searchType === "SERIAL" ? !!serial.trim() : searchType === "TYPE" ? hasDate : hasDate && !!status;
  const canExport = !!packagingFeedbackList && packagingFeedbackList.length > 0;

  const dateField = (
    <ReportField label="Date Range" required>
      <RangePicker
        className="w-full h-[40px]"
        presets={rangePresets}
        onChange={handleDateChange}
        disabledDate={(current) => current && current > dayjs()}
        placeholder={["Start date", "End date"]}
        value={date.from && date.to ? [date.from, date.to] : null}
        format="DD/MM/YYYY"
      />
    </ReportField>
  );

  return (
    <div className="h-[calc(100vh-100px)] bg-white flex overflow-hidden">
      <ReportSidePanel
        code="Q7"
        title="OQC Statement"
        subtitle="Packaging feedback by date, type or serial"
        railActions={[
          { label: "Search", icon: <SearchIcon fontSize="small" />, onClick: handleSearch, disabled: !canSearch, loading: packagingFeedbackLoading },
          { label: "Export to Excel", icon: <Icons.download fontSize="small" />, onClick: onBtExport, disabled: !canExport },
        ]}
        footer={
          <>
            <MuiTooltip title={canExport ? "Export results to Excel" : "Search first to export"} placement="top">
              <span>
                <Button variant="outlined" disabled={!canExport} onClick={onBtExport} startIcon={<Icons.download fontSize="small" />}>
                  Export
                </Button>
              </span>
            </MuiTooltip>
            <LoadingButton
              variant="contained"
              disableElevation
              loadingPosition="start"
              loading={packagingFeedbackLoading}
              onClick={handleSearch}
              disabled={!canSearch}
              startIcon={<SearchIcon fontSize="small" />}
            >
              Search
            </LoadingButton>
          </>
        }
      >
        <ReportField label="Search By">
          <Select
            size="small"
            fullWidth
            sx={{ height: 40 }}
            value={searchType}
            onChange={(e) => {
              setSearchType(e.target.value as "DATE" | "TYPE" | "SERIAL");
              setDate({ from: null, to: null });
              setSerial("");
              setStatus("");
              setType("");
            }}
          >
            <MenuItem value="DATE">Date Range</MenuItem>
            <MenuItem value="TYPE">By Type</MenuItem>
            <MenuItem value="SERIAL">Serial No.</MenuItem>
          </Select>
        </ReportField>

        {searchType === "DATE" && (
          <>
            {dateField}
            <ReportField label="Status" required>
              <Select
                size="small"
                fullWidth
                sx={{ height: 40 }}
                value={status}
                onChange={(e) => setStatus(e.target.value as "" | "PASS" | "FAIL")}
                displayEmpty
              >
                <MenuItem value="" disabled><em>Select status</em></MenuItem>
                <MenuItem value="PASS">PASS</MenuItem>
                <MenuItem value="FAIL">FAIL</MenuItem>
              </Select>
            </ReportField>
          </>
        )}

        {searchType === "TYPE" && (
          <>
            <ReportField label="Type" hint="Optional: leave as All to include every type">
              <Select
                size="small"
                fullWidth
                sx={{ height: 40 }}
                value={type}
                onChange={(e) => setType(e.target.value as "" | "SWIPE" | "SOUND")}
                displayEmpty
              >
                <MenuItem value=""><em>All</em></MenuItem>
                <MenuItem value="SWIPE">SWIPE</MenuItem>
                <MenuItem value="SOUND">SOUND</MenuItem>
              </Select>
            </ReportField>
            {dateField}
          </>
        )}

        {searchType === "SERIAL" && (
          <ReportField label="Serial No." required>
            <TextField
              size="small"
              fullWidth
              placeholder="Enter serial number"
              value={serial}
              onChange={(e) => setSerial(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") handleSearch(); }}
            />
          </ReportField>
        )}
      </ReportSidePanel>

      <div className="flex-1 min-w-0">
        <Q7ReportTable ref={tableRef} gridRef={gridRef} />
      </div>
    </div>
  );
};

export default Q7Report;
