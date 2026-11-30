import MuiTooltip from "@/components/reusable/MuiTooltip";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
import React, { useState } from "react";
import { DatePicker } from "antd";
import dayjs from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { rangePresets } from "@/utils/rangePresets";
import { Icons } from "@/components/icons";
import LoadingButton from "@mui/lab/LoadingButton";
import { showToast } from "@/utils/toasterContext";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getR17Data } from "@/features/report/report/reportSlice";
import { useSocketContext } from "@/components/context/SocketContext";
import R17ReportTable from "@/table/report/R17ReportTable";
import SelectDeviceWithType from "@/components/reusable/SelectDeviceWithType";
import { FormControl, MenuItem, Select } from "@mui/material";
import SelectComponent from "@/components/reusable/SelectComponent";
dayjs.extend(customParseFormat);
const { RangePicker } = DatePicker;
const dateFormat = "DD-MM-YYYY";

const R17Report: React.FC = () => {
  const [date, setDate] = useState<{ from: string; to: string } | null>(null);
  const [pageSize, setPageSize] = useState(20);
  const [device, setDevice] = useState<any>(null);
  const [filterType, setFilterType] = useState<string>("DEVICE");
  const { emitDownloadR17Report ,isConnected} = useSocketContext();

  const dispatch = useAppDispatch();
  const { getR17DataLoading } = useAppSelector((state) => state.report);

  const handleDownload = () => {
    if (!date?.from || !date?.to) {
      showToast("Please select a date range", "error");
      return;
    }
    emitDownloadR17Report({ from: date.from, to: date.to, device: device?.id, type: filterType });
  };

  const handlePageChange = (newPage: number) => {
    if (date) {
      dispatch(
        getR17Data({
          ...date,
          page: newPage,
          limit: pageSize,
          device: device?.id,
          type: filterType,
        })
      );
    }
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    if (date) {
      dispatch(
        getR17Data({ ...date, page: 1, limit: size, device: device?.id, type: filterType })
      );
    }
  };

  const handleSearch = () => {
    if (!date) {
      showToast("Please select a date range", "error");
    } else {
      dispatch(
        getR17Data({
          ...date,
          page: 1,
          limit: pageSize,
          device: device?.id,
          type: filterType,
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
        code="R17"
        title="Swipe Machine Functional Report"
        subtitle="Filter by device or part and date range"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleSearch, loading: getR17DataLoading },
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
              loadingPosition="start"
              loading={getR17DataLoading}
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
        <ReportField label="Filter By">
          <FormControl fullWidth size="small">
            <Select
              value={filterType}
              onChange={(e) => {
                setFilterType(e.target.value);
                setDevice(null);
              }}
            >
              <MenuItem value="DEVICE">Device</MenuItem>
              <MenuItem value="PART">Part</MenuItem>
            </Select>
          </FormControl>
        </ReportField>
        <ReportField label={filterType === "DEVICE" ? "Device" : "Part"}>
          {filterType === "DEVICE" ? (
            <SelectDeviceWithType value={device} onChange={setDevice} type="swipeMachine" />
          ) : (
            <SelectComponent value={device} onChange={(e) => setDevice(e)} label="Select Part" />
          )}
        </ReportField>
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
        <R17ReportTable
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
          pageSize={pageSize}
        />
      </div>
    </div>
  );
};

export default R17Report;
