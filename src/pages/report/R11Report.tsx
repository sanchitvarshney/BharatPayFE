import MuiTooltip from "@/components/reusable/MuiTooltip";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
import { Icons } from "@/components/icons";
import { LoadingButton } from "@mui/lab";
import { AgGridReact } from "@ag-grid-community/react";
import React, {  useRef, useState } from "react";
import dayjs, { Dayjs } from "dayjs";
import RangeSelect from "@/components/reusable/antSelecters/RangeSelect";
import { rangePresets } from "@/utils/rangePresets";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getR11Report } from "@/features/report/report/reportSlice";
import R11ReportTable from "@/table/report/R11ReportTable";
import { useSocketContext } from "@/components/context/SocketContext";
import { showToast } from "@/utils/toasterContext";

const R11Report: React.FC = () => {
  const dispatch = useAppDispatch();
  const { r11ReportLoading, r11Report } = useAppSelector(
    (state) => state.report
  );
  const [dateRange, setDateRange] = useState<{
    from: Dayjs | null;
    to: Dayjs | null;
  }>({
    from: null,
    to: null,
  });
  const gridRef = useRef<AgGridReact<any>>(null);
  const [pageSize, setPageSize] = useState<number>(20);
  const [currentPage, setCurrentPage] = useState<number>(1);
    const { emitR11Report,isConnected } = useSocketContext();

  const handleDateChange = (dates: {
    from: Dayjs | null;
    to: Dayjs | null;
  }) => {
    setDateRange(dates);
  };
  const getreport = () => {
    if (dateRange.from && dateRange.to) {
      setCurrentPage(1); // Reset to first page on new search
      dispatch(
        getR11Report({
          from: dateRange.from.format("YYYY-MM-DD"),
          to: dateRange.to.format("YYYY-MM-DD"),
          page: currentPage,
          limit: pageSize,
        })
      );
    }
  };
  // const onBtExport = useCallback(() => {
  //   gridRef.current!.api.exportDataAsExcel({
  //     sheetName: "R11 Report", // Set your desired sheet name here
  //   });
  // }, []);

   const onBtExport = () => {
    if(dateRange.from && dateRange.to){
      emitR11Report({startDate:dateRange.from?.format("YYYY-MM-DD"),endDate:dateRange.to?.format("YYYY-MM-DD")});
    }
    else{
      showToast("Please select Date range", "error");
    }
    };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    if (dateRange.from && dateRange.to) {
      dispatch(
        getR11Report({
          from: dateRange.from.format("YYYY-MM-DD"),
          to: dateRange.to.format("YYYY-MM-DD"),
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
        getR11Report({
          from: dateRange.from.format("YYYY-MM-DD"),
          to: dateRange.to.format("YYYY-MM-DD"),
          page: 1,
          limit: newPageSize,
        })
      );
    }
  };

  return (
    <div className="bg-white h-[calc(100vh-100px)] flex overflow-hidden">
      <ReportSidePanel
        code="R11"
        title="BPe Issue Report"
        subtitle="Filter by date range"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: getreport, loading: r11ReportLoading },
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
              loading={r11ReportLoading}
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
        {r11Report && (
          <div className="flex flex-col gap-[8px] pt-[4px]">
            <label className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">Device Status</label>
            <div className="grid grid-cols-3 gap-[8px]">
              <div className="rounded-md border border-green-200 bg-green-50 px-[10px] py-[8px]">
                <p className="text-[11px] text-green-700">Approved</p>
                <p className="text-[16px] font-semibold text-green-800">{r11Report?.totalApprove ?? "--"}</p>
              </div>
              <div className="rounded-md border border-amber-200 bg-amber-50 px-[10px] py-[8px]">
                <p className="text-[11px] text-amber-700">Pending</p>
                <p className="text-[16px] font-semibold text-amber-800">{r11Report?.totalPending ?? "--"}</p>
              </div>
              <div className="rounded-md border border-red-200 bg-red-50 px-[10px] py-[8px]">
                <p className="text-[11px] text-red-700">Rejected</p>
                <p className="text-[16px] font-semibold text-red-800">{r11Report?.totalReject || "--"}</p>
              </div>
            </div>
          </div>
        )}
      </ReportSidePanel>

      <div className="flex-1 min-w-0">
        <R11ReportTable
          gridRef={gridRef}
          handlePageChange={handlePageChange}
          handlePageSizeChange={handlePageSizeChange}
          pageSize={pageSize}
        />
      </div>
    </div>
  );
};

export default R11Report;
