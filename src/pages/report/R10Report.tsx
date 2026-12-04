import { useSocketContext } from "@/components/context/SocketContext";
import { Icons } from "@/components/icons";
import SegmentedToggle from "@/components/reusable/SegmentedToggle";
import { rangePresets } from "@/utils/rangePresets";
import { showToast } from "@/utils/toasterContext";
import { Button, Typography } from "@mui/material";
import { DatePicker } from "antd";
import dayjs, { Dayjs } from "dayjs";
import React, { useState } from "react";
const { RangePicker } = DatePicker;

type DeviceType = "SOUNDBOX" | "SWIPE";

const deviceTypeOptions = [
  { value: "SOUNDBOX", label: "SoundBox", minWidth: 130 },
  { value: "SWIPE", label: "Swipe Device", minWidth: 130 },
];

const R10Report: React.FC = () => {
  const { isConnected } = useSocketContext();
  const { emitDownloadR10Report, emitDownloadSwipeR10Report } =
    useSocketContext();
  const [date, setDate] = useState<{ from: Dayjs | null; to: Dayjs | null }>({
    from: null,
    to: null,
  });
  const [deviceType, setDeviceType] = useState<DeviceType>("SOUNDBOX");

  const handleDateChange = (range: [Dayjs | null, Dayjs | null] | null) => {
    if (range) {
      setDate({ from: range[0], to: range[1] });
    } else {
      setDate({ from: null, to: null });
    }
  };

  const downloadReport = () => {
    if (!date.from || !date.to)
      return showToast("Please select date range", "error");

    const reportPayload = {
      type: deviceType,
      fromDate: date.from?.format("DD-MM-YYYY"),
      toDate: date.to?.format("DD-MM-YYYY"),
    };

    if (deviceType === "SOUNDBOX") {
      emitDownloadR10Report(reportPayload);
    } else {
      emitDownloadSwipeR10Report(reportPayload);
    }

    showToast(`Download started: ${deviceType === "SOUNDBOX" ? "SoundBox" : "Swipe Device"} report`, "success");
  };

  const canDownload = isConnected && !!date.from && !!date.to;

  return (
    <div className="h-full bg-slate-50 flex items-center justify-center p-[16px] overflow-y-auto">
      <div className="w-full max-w-[460px] bg-white border border-neutral-200 rounded-lg shadow-sm overflow-hidden">
        <div className="flex items-center gap-[12px] px-[20px] h-[64px] border-b border-neutral-200 bg-neutral-50">
          <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center text-[13px] font-bold">
            R10
          </div>
          <div className="min-w-0">
            <Typography component="h1" fontSize={16} fontWeight={600} className="text-slate-700 leading-tight">
              MONO Report
            </Typography>
            <Typography fontSize={12} className="text-slate-500">
              Device details with SIM, operator and QR info
            </Typography>
          </div>
        </div>

        <div className="px-[20px] py-[20px] flex flex-col gap-[18px]">
          <div className="flex flex-col gap-[6px]">
            <label className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">
              Device Type <span className="text-red-500">*</span>
            </label>
            <SegmentedToggle value={deviceType} options={deviceTypeOptions} onChange={(v) => setDeviceType(v as DeviceType)} />
          </div>
          <div className="flex flex-col gap-[6px]">
            <label className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">
              Date Range <span className="text-red-500">*</span>
            </label>
            <RangePicker
              className="w-full h-[40px]"
              presets={rangePresets}
              onChange={handleDateChange}
              disabledDate={(current) => current && current > dayjs()}
              placeholder={["Start date", "End date"]}
              value={date.from && date.to ? [date.from, date.to] : null}
              format="DD/MM/YYYY"
            />
            <span className="text-[12px] text-slate-500">
              Includes serial number, operator, SIM number, SIM status, QR URL, inserted by, date and time.
            </span>
          </div>
        </div>

        <div className="h-[60px] flex items-center justify-between gap-[10px] px-[20px] border-t border-neutral-200 bg-neutral-50">
          <span className="flex items-center gap-[6px] text-[12px] text-slate-500">
            <span className={`h-[8px] w-[8px] rounded-full ${isConnected ? "bg-green-500" : "bg-red-500"}`} />
            {isConnected ? "Connected" : "Not connected"}
          </span>
          <Button
            disabled={!canDownload}
            onClick={downloadReport}
            variant="contained"
            disableElevation
            startIcon={<Icons.download fontSize="small" />}
          >
            Download
          </Button>
        </div>
      </div>
    </div>
  );
};

export default R10Report;
