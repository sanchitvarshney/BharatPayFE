import { useSocketContext } from "@/components/context/SocketContext";
import { Icons } from "@/components/icons";
import { rangePresets } from "@/utils/rangePresets";
import { showToast } from "@/utils/toasterContext";
import { Button, Typography } from "@mui/material";
import { DatePicker } from "antd";
import dayjs, { Dayjs } from "dayjs";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import DevicesOtherOutlinedIcon from "@mui/icons-material/DevicesOtherOutlined";
import LocalShippingOutlinedIcon from "@mui/icons-material/LocalShippingOutlined";
import React, { useState } from "react";
const { RangePicker } = DatePicker;

type DeviceType = "sound" | "swipe";
type ReportType = "device" | "awb";

const reportTypeOptions: {
  value: ReportType;
  label: string;
  description: string;
  icon: React.ReactNode;
}[] = [
  {
    value: "device",
    label: "Device",
    description: "Sound box or swipe devices",
    icon: <DevicesOtherOutlinedIcon fontSize="small" />,
  },
  {
    value: "awb",
    label: "AWB",
    description: "Airway bill shipments",
    icon: <LocalShippingOutlinedIcon fontSize="small" />,
  },
];

const deviceTypeOptions: { value: DeviceType; label: string }[] = [
  { value: "sound", label: "Sound Box" },
  { value: "swipe", label: "Swipe Device" },
];

const R27Report: React.FC = () => {
  const { isConnected, emitDownloadR27ReportSound, emitAwbReconciliationReport } =
    useSocketContext();
  const [reportType, setReportType] = useState<ReportType>("device");
  const [date, setDate] = useState<{ from: Dayjs | null; to: Dayjs | null }>({
    from: null,
    to: null,
  });
  const [deviceType, setDeviceType] = useState<DeviceType>("sound");

  const handleDateChange = (range: [Dayjs | null, Dayjs | null] | null) => {
    if (range) {
      setDate({ from: range[0], to: range[1] });
    } else {
      setDate({ from: null, to: null });
    }
  };

  const downloadReport = () => {
    if (!date.from || !date.to || (reportType === "device" && !deviceType))
      return showToast("Please select correct details", "error");

    if (reportType === "awb") {
      emitAwbReconciliationReport({
        type: "DATE",
        fromDate: date.from.format("DD-MM-YYYY"),
        toDate: date.to.format("DD-MM-YYYY"),
      });
      showToast("Download started: AWB reconciliation report", "success");
      return;
    }

    const reportPayload = {
      fromDate: date.from?.format("DD-MM-YYYY"),
      endDate: date.to?.add(1, "day").format("DD-MM-YYYY"),
      type: deviceType,
    };

    emitDownloadR27ReportSound(reportPayload);

    showToast(`Download started: ${deviceType === "sound" ? "Sound Box" : "Swipe Device"} report`, "success");
  };

  const canDownload = isConnected && !!date.from && !!date.to;

  return (
    <div className="h-full bg-slate-50 flex items-center justify-center p-[16px] overflow-y-auto">
      <div className="w-full max-w-[460px] bg-white border border-neutral-200 rounded-lg shadow-sm overflow-hidden">
        <div className="flex items-center gap-[12px] px-[20px] h-[64px] border-b border-neutral-200 bg-neutral-50">
          <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center text-[13px] font-bold">
            R27
          </div>
          <div className="min-w-0">
            <Typography component="h1" fontSize={16} fontWeight={600} className="text-slate-700 leading-tight">
              Reconciliation Report
            </Typography>
            <Typography fontSize={12} className="text-slate-500">
              Device or AWB reconciliation by date range
            </Typography>
          </div>
        </div>

        <div className="px-[20px] py-[20px] flex flex-col gap-[18px]">
          <div className="flex flex-col gap-[8px]">
            <label id="r27-report-type" className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">
              Report Type <span className="text-red-500">*</span>
            </label>
            <div role="radiogroup" aria-labelledby="r27-report-type" className="grid grid-cols-2 gap-[10px]">
              {reportTypeOptions.map((option) => {
                const selected = reportType === option.value;
                return (
                  <button
                    key={option.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setReportType(option.value)}
                    className={`relative flex items-start gap-[10px] rounded-lg border px-[12px] py-[10px] text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                      selected
                        ? "border-cyan-500 bg-cyan-50"
                        : "border-neutral-200 bg-white hover:border-neutral-300 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`mt-[1px] flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-md ${
                        selected ? "bg-cyan-600 text-white" : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {option.icon}
                    </span>
                    <span className="min-w-0">
                      <span className={`block text-[14px] font-semibold ${selected ? "text-cyan-800" : "text-slate-700"}`}>
                        {option.label}
                      </span>
                      <span className="block text-[12px] leading-[16px] text-slate-500">{option.description}</span>
                    </span>
                    {selected && (
                      <CheckCircleRoundedIcon sx={{ fontSize: 18 }} className="absolute right-[8px] top-[8px] text-cyan-600" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
          {reportType === "device" && (
            <div className="flex flex-col gap-[8px]">
              <label id="r27-device-type" className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">
                Device Type <span className="text-red-500">*</span>
              </label>
              <div role="radiogroup" aria-labelledby="r27-device-type" className="grid grid-cols-2 gap-[10px]">
                {deviceTypeOptions.map((option) => {
                  const selected = deviceType === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setDeviceType(option.value)}
                      className={`flex h-[40px] items-center gap-[10px] rounded-md border px-[12px] text-[13px] font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400 ${
                        selected
                          ? "border-cyan-500 bg-cyan-50 text-cyan-800"
                          : "border-neutral-200 bg-white text-slate-600 hover:border-neutral-300 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className={`flex h-[16px] w-[16px] shrink-0 items-center justify-center rounded-full border-2 ${
                          selected ? "border-cyan-600" : "border-slate-300"
                        }`}
                      >
                        {selected && <span className="h-[8px] w-[8px] rounded-full bg-cyan-600" />}
                      </span>
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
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
            <span className="text-[12px] text-slate-500">Both start and end dates are included.</span>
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

export default R27Report;
