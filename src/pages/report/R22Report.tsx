import React, { useState } from "react";
import { DatePicker } from "antd";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
// import { rangePresets } from "@/utils/rangePresets";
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
const { MonthPicker } = DatePicker;
// const dateFormat = "MM";

const R22Report: React.FC = () => {
  const [date, setDate] = useState<any | null>(null);
  const [pageSize, setPageSize] = useState(20);
  const { emitDownloadR22Report, isConnected } = useSocketContext();

  const dispatch = useAppDispatch();
  const { getR17DataLoading } = useAppSelector((state) => state.report);

  const handleDownload = () => {
    
    if (!date) {
      showToast("Please select a date ", "error");
      return;
    }
    emitDownloadR22Report({ fromDate: `${date}-01`, toDate: `${date}-31` });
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
      dispatch(getR18Data({ ...date, page: 1, limit: size }));
    }
  };

  return (
    <div className="bg-white h-[calc(100vh-100px)] flex overflow-hidden">
      <ReportSidePanel
        code="R22"
        title="Billing Report"
        subtitle="Select a month to download"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleDownload, disabled: !date, loading: getR17DataLoading },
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
              onClick={handleDownload}
              startIcon={<Icons.search fontSize="small" />}
              variant="contained"
              disableElevation
            >
              Search
            </LoadingButton>
          </>
        }
      >
        <ReportField label="Month" required>
          <MonthPicker
            className="w-full h-[40px]"
            value={date ? dayjs(date, "YYYY-MM") : null}
            onChange={(value) => {
              setDate(value ? value.format("YYYY-MM") : null);
            }}
            disabledDate={(current) => current && current > dayjs()}
            placeholder={"Select a month"}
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

export default R22Report;
