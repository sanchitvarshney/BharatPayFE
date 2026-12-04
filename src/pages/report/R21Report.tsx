import React, { useState, useRef } from "react";
import dayjs, { Dayjs } from "dayjs";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import LoadingButton from "@mui/lab/LoadingButton";
import { Icons } from "@/components/icons";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
import { rangePresets } from "@/utils/rangePresets";
import RangeSelect from "@/components/reusable/antSelecters/RangeSelect";
import R21ReportTable from "@/table/report/R21ReportTable";
import { showToast } from "@/utils/toasterContext";
import { getR21Report } from "@/features/report/report/reportSlice";
import { AgGridReact } from "@ag-grid-community/react";
// import { useSocketContext } from "@/components/context/SocketContext";

const R21Report: React.FC = () => {
  const gridRef = useRef<AgGridReact>(null);
  const [dateRange, setDateRange] = useState<{
    from: Dayjs | null;
    to: Dayjs | null;
  }>({
    from: null,
    to: null,
  });

  const dispatch = useAppDispatch();
  const { getR21DataLoading } = useAppSelector((state) => state.report);
  // const { swipeMachineInward,isConnected } = useSocketContext();

  const handleDateChange = (dates: {
    from: Dayjs | null;
    to: Dayjs | null;
  }) => {
    setDateRange(dates);
  };

  const handleSearch = () => {
    if (!dateRange.from && !dateRange.to) {
      showToast("Please select a date range", "error");
    } else {
      dispatch(
        getR21Report({
          from: dayjs(dateRange.from).format("DD-MM-YYYY"),
          to: dayjs(dateRange.to).format("DD-MM-YYYY"),
        })
      );
    }
  };

  return (
    <div className="bg-white h-[calc(100vh-100px)] flex overflow-hidden">
      <ReportSidePanel
        code="R21"
        title="AWB Scan SKU Report"
        subtitle="Filter by date range"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleSearch, disabled: !dateRange.from || !dateRange.to, loading: getR21DataLoading },
        ]}
        footer={
          <>
            <LoadingButton
              loading={getR21DataLoading}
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
      </ReportSidePanel>

      <div className="flex-1 min-w-0">
        <R21ReportTable gridRef={gridRef} />
      </div>
    </div>
  );
};

export default R21Report;
