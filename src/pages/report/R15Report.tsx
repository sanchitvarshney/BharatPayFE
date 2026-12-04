import MuiTooltip from "@/components/reusable/MuiTooltip";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
import { Icons } from "@/components/icons";
import { LoadingButton } from "@mui/lab";
import { AgGridReact } from "@ag-grid-community/react";
import React, { useRef, useState } from "react";
import dayjs, { Dayjs } from "dayjs";
import RangeSelect from "@/components/reusable/antSelecters/RangeSelect";
import { rangePresets } from "@/utils/rangePresets";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getR15Report } from "@/features/report/report/reportSlice";
import SelectLocation from "@/components/reusable/SelectLocation";
import { showToast } from "@/utils/toasterContext";
import R15ReportTable from "@/table/report/R15ReportTable";
import { useSocketContext } from "@/components/context/SocketContext";

const R15Report: React.FC = () => {
  const dispatch = useAppDispatch();
  const { r15ReportLoading } = useAppSelector(
    (state) => state.report
  );
  const [dateRange, setDateRange] = useState<{
    from: Dayjs | null;
    to: Dayjs | null;
  }>({
    from: null,
    to: null,
  });
  const [location, setLocation] = useState<any>(null);
  const gridRef = useRef<AgGridReact<any>>(null);
  const [pageSize, setPageSize] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
    const { emitR15Report,isConnected } = useSocketContext();

  const handleDateChange = (dates: {
    from: Dayjs | null;
    to: Dayjs | null;
  }) => {
    setDateRange(dates);
  };

  const getreport = () => {
    if (dateRange.from && dateRange.to && location) {
      setCurrentPage(1); // Reset to first page on new search
      dispatch(
        getR15Report({
          from: dayjs(dateRange.from).format("YYYY-MM-DD"),
          to: dayjs(dateRange.to).format("YYYY-MM-DD"),
          location: location?.id,
          page: currentPage,
          limit: pageSize,
        })
      );
    } else {
      showToast("Please select Date range and Location", "error");
    }
  };
  // const onBtExport = useCallback(() => {
  //   gridRef.current!.api.exportDataAsExcel({
  //     sheetName: "R15 Report", // Set your desired sheet name here
  //   });
  // }, []);
   const onBtExport = () => {
    emitR15Report({ fromDate: dayjs(dateRange.from).format("YYYY-MM-DD"), toDate: dayjs(dateRange.to).format("YYYY-MM-DD"),location: location?.id,sortBy:"physicalDt",sortOrder:"DESC" });
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    if (dateRange.from && dateRange.to && location) {
      dispatch(
        getR15Report({
          from: dayjs(dateRange.from).format("YYYY-MM-DD"),
          to: dayjs(dateRange.to).format("YYYY-MM-DD"),
          location: location?.id,
          page: page,
          limit: pageSize,
        })
      );
    }
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when changing page size
    if (dateRange.from && dateRange.to && location) {
      dispatch(
        getR15Report({
          from: dayjs(dateRange.from).format("YYYY-MM-DD"),
          to: dayjs(dateRange.to).format("YYYY-MM-DD"),
          location: location?.id,
          page: 1,
          limit: newPageSize,
        })
      );
    }
  };

  return (
    <div className="bg-white h-[calc(100vh-100px)] flex overflow-hidden">
      <ReportSidePanel
        code="R15"
        title="Physical Quantity Report"
        subtitle="Filter by date range and location"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: getreport, loading: r15ReportLoading },
          { label: "Download", icon: <Icons.download fontSize="small" />, onClick: onBtExport, disabled: !isConnected },
        ]}
        footer={
          <>
            <MuiTooltip title={isConnected ? "Download full report as Excel" : "Download unavailable: not connected"} placement="top">
              <span>
                <LoadingButton
                  variant="outlined"
                  disabled={!isConnected}
                  onClick={() => onBtExport()}
                  startIcon={<Icons.download fontSize="small" />}
                >
                  Download
                </LoadingButton>
              </span>
            </MuiTooltip>
            <LoadingButton
              loadingPosition="start"
              loading={r15ReportLoading}
              onClick={getreport}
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
        <ReportField label="Location" required>
          <SelectLocation value={location} onChange={(e) => setLocation(e)} label="Select location" />
        </ReportField>
      </ReportSidePanel>

      <div className="flex-1 min-w-0">
        <R15ReportTable
          gridRef={gridRef}
          handlePageChange={handlePageChange}
          handlePageSizeChange={handlePageSizeChange}
          pageSize={pageSize}
        />
      </div>
    </div>
  );
};

export default R15Report;
