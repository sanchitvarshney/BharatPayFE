import MuiTooltip from "@/components/reusable/MuiTooltip";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
import React, { useState, useRef } from "react";
import dayjs, { Dayjs } from "dayjs";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import LoadingButton from "@mui/lab/LoadingButton";
import { FormControl, MenuItem, Select } from "@mui/material";
import { Icons } from "@/components/icons";
import { rangePresets } from "@/utils/rangePresets";
import RangeSelect from "@/components/reusable/antSelecters/RangeSelect";
import R16ReportTable from "@/table/report/R16ReportTable";
import { showToast } from "@/utils/toasterContext";
import { getR16Report } from "@/features/report/report/reportSlice";
import { AgGridReact } from "@ag-grid-community/react";
import { useSocketContext } from "@/components/context/SocketContext";

const R16Report: React.FC = () => {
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
  const { r16ReportLoading } = useAppSelector(
    (state) => state.report
  );
  const { swipeMachineInward,isConnected } = useSocketContext();

  const handleDateChange = (dates: {
    from: Dayjs | null;
    to: Dayjs | null;
  }) => {
    setDateRange(dates);
  };

  const handleExport = () => {
      if (!dateRange.from || !dateRange.to || !partner)
        return showToast("Please select partner and date range", "error");
      const reportPayload = {
        partner: partner,
        fromDate: dateRange.from?.format("DD-MM-YYYY"),
        toDate: dateRange.to?.format("DD-MM-YYYY"),
      };
      swipeMachineInward(reportPayload);
      showToast("Download started", "success");
    };
  

  const handleSearch = () => {
    if (!dateRange.from && !dateRange.to) {
      showToast("Please select a date range", "error");
    } else if (!partner) {
      showToast("Please select a partner", "error");
    } else {
      dispatch(
        getR16Report({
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
        code="R16"
        title="Swipe MIN Report"
        subtitle="Filter by date range and partner"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleSearch, loading: r16ReportLoading },
          { label: "Download", icon: <Icons.download fontSize="small" />, onClick: handleExport, disabled: !isConnected },
        ]}
        footer={
          <>
            <MuiTooltip title={isConnected ? "Download full report as Excel" : "Download unavailable: not connected"} placement="top">
              <span>
                <LoadingButton
                  variant="outlined"
                  disabled={!isConnected}
                  onClick={handleExport}
                  startIcon={<Icons.download fontSize="small" />}
                >
                  Download
                </LoadingButton>
              </span>
            </MuiTooltip>
            <LoadingButton
              loadingPosition="start"
              loading={r16ReportLoading}
              onClick={handleSearch}
              startIcon={<Icons.search fontSize="small" />}
              variant="contained"
              disableElevation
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
            <Select value={partner} onChange={(e) => setPartner(e.target.value)}>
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
        <R16ReportTable gridRef={gridRef} />
      </div>
    </div>
  );
};

export default R16Report;
