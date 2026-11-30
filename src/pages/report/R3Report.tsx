import React, { useRef, useState } from "react";
import { DatePicker } from "antd";
import customParseFormat from "dayjs/plugin/customParseFormat";
import dayjs, { Dayjs } from "dayjs";
import R3ReportTable from "@/table/report/R3ReportTable";
import { AgGridReact } from "@ag-grid-community/react";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getr3Report } from "@/features/report/report/reportSlice";
import LoadingButton from "@mui/lab/LoadingButton";
import { showToast } from "@/utils/toasterContext";
import { rangePresets } from "@/utils/rangePresets";
import { Icons } from "@/components/icons";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import { useSocketContext } from "@/components/context/SocketContext";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";

dayjs.extend(customParseFormat);
const { RangePicker } = DatePicker;

const R3Report: React.FC = () => {
  const dispatch = useAppDispatch();
  const { r3reportLoading } = useAppSelector((state) => state.report);
  const [date, setDate] = useState<{ from: Dayjs | null; to: Dayjs | null }>({
    from: null,
    to: null,
  });
  const [pageSize, setPageSize] = useState<number>(20);
  const { emitDownloadR3Report,isConnected } = useSocketContext();

  const gridRef = useRef<AgGridReact<any>>(null);

  const handleDateChange = (range: [Dayjs | null, Dayjs | null] | null) => {
    if (range) {
      setDate({ from: range[0], to: range[1] });
    } else {
      setDate({ from: null, to: null });
    }
  };

  const handlePageChange = (page: number) => {
    dispatch(getr3Report({ from: dayjs(date.from).format("DD-MM-YYYY"), to: dayjs(date.to).format("DD-MM-YYYY"), page: page, limit: pageSize }));
  };

  const handlePageSizeChange = (pageSize: number) => {
    setPageSize(pageSize);
    dispatch(getr3Report({ from: dayjs(date.from).format("DD-MM-YYYY"), to: dayjs(date.to).format("DD-MM-YYYY"), page: 1, limit: pageSize }));
  };
  const handleDownload = () => {
    emitDownloadR3Report({ from: dayjs(date.from).format("DD-MM-YYYY"), to: dayjs(date.to).format("DD-MM-YYYY") });
  };

  // const onBtExport = useCallback(() => {
  //   gridRef.current!.api.exportDataAsExcel({
  //     sheetName: "R3 Report", // Set your desired sheet name here
  //   });
  // }, []);

  const handleSearch = () => {
    if (!date.from || !date.to) {
      showToast("Select date range", "error");
    } else {
      dispatch(getr3Report({ from: dayjs(date.from).format("DD-MM-YYYY"), to: dayjs(date.to).format("DD-MM-YYYY"), page: 1, limit: pageSize }));
    }
  };

  return (
    <div className="bg-white h-[calc(100vh-100px)] flex overflow-hidden">
      <ReportSidePanel
        code="R3"
        title="Battery QC Report"
        subtitle="Filter by date range"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleSearch, disabled: !date.from || !date.to, loading: r3reportLoading },
          { label: "Download", icon: <Icons.download fontSize="small" />, onClick: handleDownload, disabled: !isConnected },
        ]}
        footer={
          <>
            <MuiTooltip title={isConnected ? "Download full report as Excel" : "Download unavailable: not connected"} placement="top">
              <span>
                <LoadingButton
                  variant="outlined"
                  disabled={!isConnected}
                  onClick={handleDownload}
                  startIcon={<Icons.download fontSize="small" />}
                >
                  Download
                </LoadingButton>
              </span>
            </MuiTooltip>
            <LoadingButton
              variant="contained"
              disableElevation
              startIcon={<Icons.search fontSize="small" />}
              loadingPosition="start"
              loading={r3reportLoading}
              disabled={!date.from || !date.to}
              onClick={handleSearch}
            >
              Search
            </LoadingButton>
          </>
        }
      >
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
      </ReportSidePanel>

      <div className="flex-1 min-w-0">
        <R3ReportTable gridRef={gridRef} handlePageChange={handlePageChange} handlePageSizeChange={handlePageSizeChange} pageSize={pageSize} />
      </div>
    </div>
  );
};

export default R3Report;
