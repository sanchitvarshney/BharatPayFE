import React, { useState, useRef } from "react";
import dayjs, { Dayjs } from "dayjs";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import LoadingButton from "@mui/lab/LoadingButton";
import { FormControl, MenuItem, Select } from "@mui/material";
import { Icons } from "@/components/icons";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
import { rangePresets } from "@/utils/rangePresets";
import RangeSelect from "@/components/reusable/antSelecters/RangeSelect";
import R20ReportTable from "@/table/report/R20ReportTable";
import { showToast } from "@/utils/toasterContext";
import { getR20Report } from "@/features/report/report/reportSlice";
import { AgGridReact } from "@ag-grid-community/react";
import { useSocketContext } from "@/components/context/SocketContext";

const R20Report: React.FC = () => {
  const gridRef = useRef<AgGridReact>(null);
  const [partner, setPartner] = useState<string>("eCOM");
  const [dateRange, setDateRange] = useState<{
    from: Dayjs | null;
    to: Dayjs | null;
  }>({
    from: null,
    to: null,
  });

  const dispatch = useAppDispatch();
  const { getR20DataLoading } = useAppSelector(
    (state) => state.report
  );
  const { emitAwbReportDownload, isConnected } = useSocketContext();

  const handleDateChange = (dates: {
    from: Dayjs | null;
    to: Dayjs | null;
  }) => {
    setDateRange(dates);
  };

  const handleExport = () => {
    if (!dateRange.from || !dateRange.to)
      return showToast("Please select a date range", "error");
    if (!partner) return showToast("Please select a partner", "error");
    const reportPayload = {
      start_date: dayjs(dateRange.from).format("DD-MM-YYYY"),
      end_date: dayjs(dateRange.to).format("DD-MM-YYYY"),
      partner: partner,
    };
    emitAwbReportDownload(reportPayload);
    showToast("Start downloading ", "success");
  };


  const handleSearch = () => {
    if (!dateRange.from && !dateRange.to) {
      showToast("Please select a date range", "error");
    } else if (!partner) {
      showToast("Please select a partner", "error");
    } else {
      dispatch(
        getR20Report({
          from: dayjs(dateRange.from).format("DD-MM-YYYY"),
          to: dayjs(dateRange.to).format("DD-MM-YYYY"),
          partner: partner,
          page: 1,
          limit: 20,
        })
      );
    }
  };

  return (
    <div className="bg-white h-[calc(100vh-100px)] flex overflow-hidden">
      <ReportSidePanel
        code="R20"
        title="AWB Scanning Report"
        subtitle="Filter by date range and partner"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleSearch, disabled: !dateRange.from || !dateRange.to, loading: getR20DataLoading },
          { label: "Download", icon: <Icons.download fontSize="small" />, onClick: handleExport, disabled: !isConnected || !dateRange.from || !dateRange.to },
        ]}
        footer={
          <>
            <MuiTooltip title={isConnected ? "Download full report as Excel" : "Download unavailable: not connected"} placement="top">
              <span>
                <LoadingButton
                  variant="outlined"
                  disabled={!isConnected || !dateRange.from || !dateRange.to}
                  loadingPosition="start"
                  onClick={handleExport}
                  startIcon={<Icons.download fontSize="small" />}
                >
                  Download
                </LoadingButton>
              </span>
            </MuiTooltip>
            <LoadingButton
              loading={getR20DataLoading}
              loadingPosition="start"
              startIcon={<Icons.search fontSize="small" />}
              variant="contained"
              disableElevation
              disabled={!dateRange.from || !dateRange.to}
              onClick={handleSearch}
            >
              Search
            </LoadingButton>
          </>
        }
      >
        <ReportField label="Date Range" required>
          <RangeSelect
            className="!h-[40px]"
            value={dateRange}
            onChange={handleDateChange}
            disabledDate={(current) => {
              return current ? current > dayjs() : false;
            }}
            format="DD/MM/YYYY"
            presets={rangePresets}
            placeholder={["Start date", "End date"]}
          />
        </ReportField>
        <ReportField label="Partner" required>
          <FormControl fullWidth size="small">
            <Select value={partner} onChange={(e) => setPartner(e.target.value)} sx={{ height: 40 }}>
              {[
                { value: "eKart", label: "eKart" },
                { value: "eCOM", label: "eCOM" },
                { value: "DTDC", label: "DTDC" },
                { value: "dVery", label: "dVery" },
                { value: "PLADA", label: "PLADA" },
                { value: "BILLBOX", label: "BILLBOX" },
                { value: "XPRESSBEES", label: "XPRESSBEES" },
                { value: "DARTX", label: "DARTX" },
                { value: "BLUEDART", label: "BLUEDART" },
                { value: "ShadowFox", label: "ShadowFox" },
                { value: "F1", label: "F1" },
                { value: "ALL", label: "ALL" },
              ].map((item) => (
                <MenuItem value={item.value} key={item.value}>
                  {item.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </ReportField>
      </ReportSidePanel>

      <div className="flex-1 min-w-0">
        <R20ReportTable gridRef={gridRef} />
      </div>
    </div>
  );
};

export default R20Report;
