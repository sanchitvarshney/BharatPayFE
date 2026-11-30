import React, { useEffect, useState } from "react";
import { DatePicker } from "antd";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { convertDateRangev2 } from "@/utils/converDateRangeUtills";
import R2ReportDetail from "@/table/report/R2ReportDetail";
import {
  CustomDrawer,
  CustomDrawerContent,
  CustomDrawerHeader,
  CustomDrawerTitle,
} from "@/components/reusable/CustomDrawer";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getR2Data } from "@/features/report/report/reportSlice";
import R2ReportTable from "@/table/report/R2ReportTable";
import LoadingButton from "@mui/lab/LoadingButton";
import { showToast } from "@/utils/toasterContext";
import { useSocketContext } from "@/components/context/SocketContext";
import { rangePresets } from "@/utils/rangePresets";
import { Icons } from "@/components/icons";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
import { Select } from "antd";

dayjs.extend(customParseFormat);
const { RangePicker } = DatePicker;
const dateFormat = "DD-MM-YYYY";

const R2Report: React.FC = () => {
  const [date, setDate] = useState<{ from: string; to: string } | null>(null);
  const [reportType, setReportType] = useState<string>("consumption");
  const [open, setOpen] = useState(false);
  const [pageSize, setPageSize] = useState(20);
  const { emitDownloadR2Report, onDownloadReport,isConnected } = useSocketContext();

  const dispatch = useAppDispatch();
  const { getR2DataLoading, refId } = useAppSelector((state) => state.report);
  const [loading, setLoading] = useState(false);
  const handleDownload = () => {
    emitDownloadR2Report({ from: date?.from || "", to: date?.to || "", type: reportType });
    setLoading(true);
  };

  useEffect(() => {
    onDownloadReport((_: any) => {
      setLoading(false);
      // showToast("Report downloaded successfully", "success");
    });
  }, [onDownloadReport]);

  const handlePageChange = (page: number) => {
    dispatch(getR2Data({ from: date?.from || "", to: date?.to || "", type: reportType, page: page, limit: pageSize }));
  };

  const handlePageSizeChange = (pageSize: number) => {
    setPageSize(pageSize);
    dispatch(getR2Data({ from: date?.from || "", to: date?.to || "", type: reportType, page: 1, limit: pageSize }));
  };

  const handleSearch = () => {
    if (!date) {
      showToast("Please select a date", "error");
      return;
    }
    dispatch(getR2Data({ from: date.from, to: date.to, type: reportType, page: 1, limit: pageSize }));
  };

  return (
    <>
      <CustomDrawer open={open} onOpenChange={setOpen}>
        <CustomDrawerContent
          side="right"
          className="min-w-[80%] p-0"
          onInteractOutside={(e) => e.preventDefault()}
        >
          <CustomDrawerHeader className="h-[50px] p-0 flex flex-col justify-center px-[20px] space-y-0 bg-zinc-200 gap-0">
            <CustomDrawerTitle className="text-slate-600 font-[500] p-0">
              Ref ID: {"#" + refId}
            </CustomDrawerTitle>
          </CustomDrawerHeader>
          <div className="h-[calc(100vh-50px)] ">
            <R2ReportDetail />
          </div>
        </CustomDrawerContent>
      </CustomDrawer>

      <div className="bg-white h-[calc(100vh-100px)] flex overflow-hidden">
        <ReportSidePanel
          code="R2"
          title="TRC Report"
          subtitle="Filter by type and date range"
          railActions={[
            { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleSearch, disabled: !date, loading: getR2DataLoading },
            { label: "Download", icon: <Icons.download fontSize="small" />, onClick: handleDownload, disabled: !isConnected, loading },
          ]}
          footer={
            <>
              <MuiTooltip title={isConnected ? "Download full report as Excel" : "Download unavailable: not connected"} placement="top">
                <span>
                  <LoadingButton
                    variant="outlined"
                    disabled={!isConnected}
                    loading={loading}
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
                loading={getR2DataLoading}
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
          <ReportField label="Report Type">
            <Select
              className="w-full h-[40px]"
              value={reportType}
              onChange={(value) => setReportType(value)}
              options={[
                { value: "consumption", label: "Consumption" },
                { value: "without_consumption", label: "Without Consumption" },
              ]}
            />
          </ReportField>
          <ReportField label="Date Range" required>
            <RangePicker
              className="w-full h-[40px]"
              value={[date ? dayjs(date.from, dateFormat) : null, date ? dayjs(date.to, dateFormat) : null]}
              onChange={(value) => {
                const newDate = convertDateRangev2(value!);
                setDate(newDate);
              }}
              disabledDate={(current) => current && current > dayjs()}
              presets={rangePresets}
              placeholder={["Start date", "End date"]}
              format={dateFormat}
            />
          </ReportField>
        </ReportSidePanel>

        <div className="flex-1 min-w-0">
          <R2ReportTable setOpen={setOpen} pageSize={pageSize} handlePageChange={handlePageChange} handlePageSizeChange={handlePageSizeChange} />
        </div>
      </div>
    </>
  );
};

export default R2Report;
