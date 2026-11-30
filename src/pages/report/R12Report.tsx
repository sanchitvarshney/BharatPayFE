import { Icons } from "@/components/icons";
import { getR12Report } from "@/features/report/report/reportSlice";
import { AppDispatch } from "@/features/Store";
import { rangePresets } from "@/utils/rangePresets";
import { showToast } from "@/utils/toasterContext";
import LoadingButton from "@mui/lab/LoadingButton";
import { Typography } from "@mui/material";
import { DatePicker } from "antd";
import dayjs, { Dayjs } from "dayjs";
import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
const { RangePicker } = DatePicker;

const R12Report: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { r12ReportLoading } = useSelector((state: any) => state.report);
  const [date, setDate] = useState<{ from: Dayjs | null; to: Dayjs | null }>({
    from: null,
    to: null,
  });

  const handleDateChange = (range: [Dayjs | null, Dayjs | null] | null) => {
    if (range) {
      setDate({ from: range[0], to: range[1] });
    } else {
      setDate({ from: null, to: null });
    }
  };

  const downloadReport = () => {
    if (!date.from || !date.to)
      return showToast("Please select a date range", "error");
    const reportPayload = {
      from: date.from?.format("YYYY-MM-DD"),
      to: date.to?.format("YYYY-MM-DD"),
    };
    dispatch(getR12Report(reportPayload)).then((res: any) => {
      if (res?.payload?.data?.success == true) {
        window.open(res?.payload?.data?.data, "_blank");
      }
    });
  };

  return (
    <div className="h-full bg-slate-50 flex items-center justify-center p-[16px] overflow-y-auto">
      <div className="w-full max-w-[460px] bg-white border border-neutral-200 rounded-lg shadow-sm overflow-hidden">
        <div className="flex items-center gap-[12px] px-[20px] h-[64px] border-b border-neutral-200 bg-neutral-50">
          <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center text-[13px] font-bold">
            R12
          </div>
          <div className="min-w-0">
            <Typography component="h1" fontSize={16} fontWeight={600} className="text-slate-700 leading-tight">
              TRC Assembly Report
            </Typography>
            <Typography fontSize={12} className="text-slate-500">
              Part code consumption at TRC and Assembly
            </Typography>
          </div>
        </div>

        <div className="px-[20px] py-[20px] flex flex-col gap-[18px]">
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
              Contains part code consumption at the TRC and Assembly locations.
            </span>
          </div>
        </div>

        <div className="h-[60px] flex items-center justify-between gap-[10px] px-[20px] border-t border-neutral-200 bg-neutral-50">
          <span className="text-[12px] text-slate-500">The file opens in a new tab</span>
          <LoadingButton
            disabled={!date.from || !date.to}
            loading={r12ReportLoading}
            loadingPosition="start"
            onClick={downloadReport}
            variant="contained"
            disableElevation
            startIcon={<Icons.download fontSize="small" />}
          >
            Download
          </LoadingButton>
        </div>
      </div>
    </div>
  );
};

export default R12Report;
