import React, { useState } from "react";
import { DatePicker } from "antd";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { rangePresets } from "@/utils/rangePresets";
import { Icons } from "@/components/icons";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
import LoadingButton from "@mui/lab/LoadingButton";
import { showToast } from "@/utils/toasterContext";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getR18Data } from "@/features/report/report/reportSlice";
import { useSocketContext } from "@/components/context/SocketContext";
import R18ReportTable from "@/table/report/R18ReportTable";
dayjs.extend(customParseFormat);
const { RangePicker } = DatePicker;
const dateFormat = "DD-MM-YYYY";

const R18Report: React.FC = () => {
  const [date, setDate] = useState<{ from: string; to: string } | null>(null);
  const [pageSize, setPageSize] = useState(20);
  const { emitDownloadR18Report,isConnected } = useSocketContext();

  const dispatch = useAppDispatch();
  const { getR17DataLoading } = useAppSelector((state) => state.report);

  const handleDownload = () => {
    if (!date?.from || !date?.to) {
      showToast("Please select a date range", "error");
      return;
    }
    emitDownloadR18Report({ fromDate: date.from, toDate: date.to });
  };

  const handlePageChange = (newPage: number) => {
    if (date) {
      dispatch(
        getR18Data({
          ...date,
          page: newPage,
          limit: pageSize,
        })
      );
    }
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    if (date) {
      dispatch(
        getR18Data({ ...date, page: 1, limit: size })
      );
    }
  };

  const handleSearch = () => {
    if (!date) {
      showToast("Please select a date range", "error");
    } else {
      dispatch(
        getR18Data({
          ...date,
          page: 1,
          limit: pageSize,
        })
      ).then((res: any) => {
        if (res.payload?.data?.status === "success") {
          showToast("Report loaded successfully", "success");
        }
      });
    }
  };

  return (
    <div className="bg-white h-[calc(100vh-100px)] flex overflow-hidden">
      <ReportSidePanel
        code="R18"
        title="Swipe Machine Rejection Report"
        subtitle="Filter by date range"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleSearch, disabled: !date, loading: getR17DataLoading },
          { label: "Download", icon: <Icons.download fontSize="small" />, onClick: handleDownload, disabled: !isConnected || !date },
        ]}
        footer={
          <>
            <MuiTooltip title={isConnected ? "Download full report as Excel" : "Download unavailable: not connected"} placement="top">
              <span>
                <LoadingButton
                  variant="outlined"
                  disabled={!isConnected || !date}
                  loadingPosition="start"
                  onClick={handleDownload}
                  startIcon={<Icons.download fontSize="small" />}
                >
                  Download
                </LoadingButton>
              </span>
            </MuiTooltip>
            <LoadingButton
              loadingPosition="start"
              loading={getR17DataLoading}
              disabled={!date}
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
          <RangePicker
            className="w-full h-[40px]"
            value={[date ? dayjs(date.from, dateFormat) : null, date ? dayjs(date.to, dateFormat) : null]}
            onChange={(value) => {
              if (value) {
                setDate({
                  from: value[0]?.format(dateFormat) || "",
                  to: value[1]?.format(dateFormat) || "",
                });
              } else {
                setDate(null);
              }
            }}
            disabledDate={(current) => current && current > dayjs()}
            presets={rangePresets}
            placeholder={["Start date", "End date"]}
            format={dateFormat}
          />
        </ReportField>
      </ReportSidePanel>

      <div className="flex-1 min-w-0">
        <R18ReportTable
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          pageSize={pageSize}
        />
      </div>
    </div>
  );
};

export default R18Report;
