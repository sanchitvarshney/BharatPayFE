import { Icons } from "@/components/icons";
import SelectDevice, { DeviceType } from "@/components/reusable/SelectSku";
import { getQ4DatA } from "@/features/query/query/querySlice";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { formatNumber } from "@/utils/numberFormatUtils";
import { showToast } from "@/utils/toasterContext";
import { LoadingButton } from "@mui/lab";
import { FormControl, MenuItem, Select, Skeleton, Typography } from "@mui/material";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
import React, { useState } from "react";
import { DatePicker } from "antd";
import dayjs, { Dayjs } from "dayjs";
import { useSocketContext } from "@/components/context/SocketContext";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import { rangePresets } from "@/utils/rangePresets";

const { RangePicker } = DatePicker;

const InfoRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex items-start justify-between gap-[12px] py-[6px] text-[13px]">
    <span className="text-slate-500 shrink-0">{label}</span>
    <span className="font-medium text-slate-700 text-right break-words min-w-0">{value ?? "--"}</span>
  </div>
);

const Q4query: React.FC = () => {
  const [component, setComponent] = React.useState<DeviceType | null>(null);
  const [deviceType, setDeviceType] = useState<string>("");
  const dispatch = useAppDispatch();
  const { q4Data, q4DataLoading } = useAppSelector((state) => state.query);

  const { emitClosingStockDownload, isConnected } = useSocketContext();
  const [downloadRange, setDownloadRange] = useState<[Dayjs | null, Dayjs | null] | null>(null);

  const canSearch = !!component && !!deviceType;
  const canDownload = isConnected && !!downloadRange?.[0] && !!downloadRange?.[1];

  const handleDownload = () => {
    if (!downloadRange?.[0] || !downloadRange?.[1]) {
      showToast("Please select a date range to download", "error");
      return;
    }
    emitClosingStockDownload({
      startDate: downloadRange[0].format("DD-MM-YYYY"),
      endDate: downloadRange[1].format("DD-MM-YYYY"),
    });
    showToast("Download started", "success");
  };

  const handleSearch = () => {
    if (!component || !deviceType) {
      showToast("Please select component and device type", "error");
      return;
    }
    dispatch(getQ4DatA({ id: component.id, type: deviceType }));
  };

  return (
    <div className="h-[calc(100vh-100px)] bg-white flex overflow-hidden">
      <ReportSidePanel
        code="Q4"
        title="SKU Stocks"
        subtitle="Device stock at each location"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleSearch, disabled: !canSearch, loading: q4DataLoading },
          { label: "Download closing stock", icon: <Icons.download fontSize="small" />, onClick: handleDownload, disabled: !canDownload },
        ]}
        footer={
          <>
            <MuiTooltip
              title={
                !isConnected
                  ? "Download unavailable: not connected"
                  : canDownload
                    ? "Download closing stock for the selected dates"
                    : "Select a closing stock date range first"
              }
              placement="top"
            >
              <span>
                <LoadingButton
                  variant="outlined"
                  disabled={!canDownload}
                  onClick={handleDownload}
                  startIcon={<Icons.download fontSize="small" />}
                >
                  Download
                </LoadingButton>
              </span>
            </MuiTooltip>
            <LoadingButton
              loadingPosition="start"
              loading={q4DataLoading}
              disabled={!canSearch}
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
        <ReportField label="Device Type" required>
          <FormControl fullWidth size="small">
            <Select
              value={deviceType}
              onChange={(e) => setDeviceType(e.target.value)}
              displayEmpty
              inputProps={{ "aria-label": "Device Type" }}
              sx={{ height: 40 }}
            >
              <MenuItem value="" disabled>
                <em>Select device type</em>
              </MenuItem>
              <MenuItem value="soundbox">Sound Box</MenuItem>
              <MenuItem value="swipemachine">Swipe Machine</MenuItem>
            </Select>
          </FormControl>
        </ReportField>
        <ReportField label="SKU" required>
          <SelectDevice value={component} onChange={setComponent} />
        </ReportField>

        <div className="border-t border-dashed border-neutral-300 pt-[16px]">
          <ReportField label="Closing Stock Download" hint="Downloads closing stock for all SKUs in this date range. SKU and device type are not used.">
            <RangePicker
              className="w-full h-[40px]"
              value={downloadRange}
              onChange={(value) => setDownloadRange(value)}
              disabledDate={(current) => current && current > dayjs().endOf("day")}
              presets={rangePresets}
              placeholder={["Start date", "End date"]}
              format="DD-MM-YYYY"
            />
          </ReportField>
        </div>

        {q4Data && (
          <div className="rounded-lg border border-neutral-200 px-[14px] py-[10px]">
            <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-500 mb-[4px]">Device Info</p>
            <div className="divide-y divide-neutral-100">
              <InfoRow label="Device Code" value={q4Data?.component?.sku} />
              <InfoRow label="Name" value={q4Data?.component?.name} />
              <InfoRow label="Unit" value={q4Data?.component?.uom} />
            </div>
          </div>
        )}
      </ReportSidePanel>

      <div className="flex-1 min-w-0 h-full overflow-y-auto">
        {q4Data ? (
          <>
            <div className="flex items-center px-[20px] h-[64px] justify-between gap-[12px] border-b border-neutral-200 bg-neutral-50">
              <div className="min-w-0">
                <Typography component="h2" fontSize={16} fontWeight={600} className="text-slate-700 truncate">
                  Device stock at locations
                </Typography>
                <Typography fontSize={12} className="text-slate-500">
                  As on till date
                </Typography>
              </div>
              <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-[12px] py-[4px] text-right">
                <p className="text-[11px] text-cyan-700 leading-tight">Total</p>
                <p className="text-[16px] font-semibold text-cyan-900 leading-tight">
                  {formatNumber(q4Data?.locationQty.reduce((sum, item) => sum + Number(item.closeQty), 0))}
                </p>
              </div>
            </div>
            <div className="p-[20px] grid grid-cols-[repeat(auto-fill,minmax(180px,1fr))] gap-[12px]">
              {q4DataLoading
                ? Array.from({ length: 6 }).map((_, index) => (
                    <Skeleton key={index} variant="rounded" className="h-[88px]" />
                  ))
                : q4Data?.locationQty.map((item, index) => (
                    <div
                      key={index}
                      className="rounded-lg border border-neutral-200 bg-white px-[14px] py-[12px] flex flex-col gap-[4px] shadow-sm"
                    >
                      <span className="text-[13px] font-medium text-slate-600 break-words">{item.locationName}</span>
                      <span className="text-[20px] font-semibold text-slate-800">{formatNumber(item.closeQty)}</span>
                    </div>
                  ))}
            </div>
          </>
        ) : (
          <div className="flex flex-col items-center justify-center w-full h-full gap-[12px] text-center px-[20px]">
            <img src="/search.webp" alt="" className="w-[240px] opacity-50" />
            <p className="text-[15px] font-semibold text-slate-600">No results yet</p>
            <p className="text-[13px] text-slate-500 max-w-[360px]">Choose a device type and SKU, then click Search.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Q4query;
