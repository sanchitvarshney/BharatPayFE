import { useSocketContext } from "@/components/context/SocketContext";
import { Icons } from "@/components/icons";
import SegmentedToggle from "@/components/reusable/SegmentedToggle";
import { showToast } from "@/utils/toasterContext";
import { Button, Typography } from "@mui/material";
import { DatePicker } from "antd";
import dayjs, { Dayjs } from "dayjs";
import React, { useState } from "react";

const inwardTypeOptions = [
  { value: "STORE-INWARD", label: "Store", minWidth: 110 },
  { value: "OTHERS", label: "Others", minWidth: 110 },
];

// Routed as R25 "XML Report" (see Report.tsx).
const R23Report: React.FC = () => {
  const { isConnected, emitR6XmlDownload } = useSocketContext();
  const [moduleType, setModuleType] = useState<string>("STORE-INWARD");
  const [date, setDate] = useState<Dayjs | null>(null);

  const downloadReport = () => {
    if (!date) return showToast("Please select a date", "error");
    const reportPayload = {
      type: "DATE",
      date: date.format("DD-MM-YYYY"),
      module: moduleType,
    };
    emitR6XmlDownload(reportPayload);
    showToast("Download started", "success");
  };

  const canDownload = isConnected && !!date;

  return (
    <div className="h-full bg-slate-50 flex items-center justify-center p-[16px] overflow-y-auto">
      <div className="w-full max-w-[460px] bg-white border border-neutral-200 rounded-lg shadow-sm overflow-hidden">
        <div className="flex items-center gap-[12px] px-[20px] h-[64px] border-b border-neutral-200 bg-neutral-50">
          <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center text-[13px] font-bold">
            R25
          </div>
          <div className="min-w-0">
            <Typography component="h1" fontSize={16} fontWeight={600} className="text-slate-700 leading-tight">
              XML Report
            </Typography>
            <Typography fontSize={12} className="text-slate-500">
              XML export by date and inward type
            </Typography>
          </div>
        </div>

        <div className="px-[20px] py-[20px] flex flex-col gap-[18px]">
          <div className="flex flex-col gap-[6px]">
            <label className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">
              Inward Type <span className="text-red-500">*</span>
            </label>
            <SegmentedToggle value={moduleType} options={inwardTypeOptions} onChange={setModuleType} />
          </div>
          <div className="flex flex-col gap-[6px]">
            <label className="text-[12px] font-semibold uppercase tracking-wide text-slate-500">
              Date <span className="text-red-500">*</span>
            </label>
            <DatePicker
              className="w-full h-[40px]"
              onChange={(value) => setDate(value)}
              disabledDate={(current) => current && current > dayjs()}
              placeholder="Select date"
              value={date}
              format="DD/MM/YYYY"
            />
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

export default R23Report;
