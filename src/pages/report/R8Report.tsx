import { Icons } from "@/components/icons";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
import { LoadingButton } from "@mui/lab";
import { AgGridReact } from "@ag-grid-community/react";
import React, { useRef, useState } from "react";
import dayjs, { Dayjs } from "dayjs";
import RangeSelect from "@/components/reusable/antSelecters/RangeSelect";
import { rangePresets } from "@/utils/rangePresets";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getr8Report } from "@/features/report/report/reportSlice";
import R8ReportTable from "@/table/report/R8ReportTable";
import { useSocketContext } from "@/components/context/SocketContext";

const R8Report: React.FC = () => {
  const dispatch = useAppDispatch();
  const { r8ReportLoading } = useAppSelector((state) => state.report);
  const { emitR8DeviceReport,isConnected } = useSocketContext();

  const [dateRange, setDateRange] = useState<{
    from: Dayjs | null;
    to: Dayjs | null;
  }>({
    from: null,
    to: null,
  });
  const [pageSize, setPageSize] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const gridRef = useRef<AgGridReact<any>>(null);

  const handleDateChange = (dates: {
    from: Dayjs | null;
    to: Dayjs | null;
  }) => {
    setDateRange(dates);
  };

  const getreport = () => {
    if (dateRange.from && dateRange.to) {
      setCurrentPage(1); // Reset to first page when searching
      dispatch(
        getr8Report({
          from: dateRange.from.format("DD-MM-YYYY"),
          to: dateRange.to.format("DD-MM-YYYY"),
          page: currentPage,
          limit: pageSize,
        })
      );
    }
  };

  // const onBtExport = useCallback(() => {
  //   gridRef.current!.api.exportDataAsExcel({
  //     sheetName: "R8 Report", // Set your desired sheet name here
  //   });
  // }, []);

  const onBtExport = () => {
    if (dateRange.from && dateRange.to) {
      emitR8DeviceReport({
        data:
          dateRange.from.format("DD-MM-YYYY") +
          " " +
          dateRange.to.format("DD-MM-YYYY"),
        type: "RANGE",
      });
    }
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    if (dateRange.from && dateRange.to) {
      dispatch(
        getr8Report({
          from: dateRange.from.format("DD-MM-YYYY"),
          to: dateRange.to.format("DD-MM-YYYY"),
          page: page,
          limit: pageSize,
        })
      );
    }
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when changing page size
    if (dateRange.from && dateRange.to) {
      dispatch(
        getr8Report({
          from: dateRange.from.format("DD-MM-YYYY"),
          to: dateRange.to.format("DD-MM-YYYY"),
          page: currentPage,
          limit: newPageSize,
        })
      );
    }
  };

  const hasRange = !!dateRange.from && !!dateRange.to;

  return (
    <div className="h-[calc(100vh-100px)] bg-white flex overflow-hidden">
      <ReportSidePanel
        code="R8"
        title="Material Issue Report"
        subtitle="Material issues within a date range"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: getreport, disabled: !hasRange, loading: r8ReportLoading },
          { label: "Download", icon: <Icons.download fontSize="small" />, onClick: onBtExport, disabled: !isConnected || !hasRange },
        ]}
        footer={
          <>
            <MuiTooltip title={isConnected ? "Download full report as Excel" : "Download unavailable: not connected"} placement="top">
              <span>
                <LoadingButton
                  variant="outlined"
                  disabled={!isConnected || !hasRange}
                  onClick={() => onBtExport()}
                  startIcon={<Icons.download fontSize="small" />}
                >
                  Download
                </LoadingButton>
              </span>
            </MuiTooltip>
            <LoadingButton
              loadingPosition="start"
              loading={r8ReportLoading}
              disabled={!hasRange}
              variant="contained"
              disableElevation
              startIcon={<Icons.search fontSize="small" />}
              onClick={getreport}
            >
              Search
            </LoadingButton>
          </>
        }
      >
        <ReportField label="Date Range" required>
          <RangeSelect
            className="!h-[40px] !border !rounded-md"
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
        <R8ReportTable
          gridRef={gridRef}
          handlePageChange={handlePageChange}
          handlePageSizeChange={handlePageSizeChange}
          pageSize={pageSize}
        />
      </div>
    </div>
  );
};

export default R8Report;
