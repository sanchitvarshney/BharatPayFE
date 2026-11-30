import { Icons } from "@/components/icons";
import { LoadingButton } from "@mui/lab";
import React, { useCallback, useRef, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { AgGridReact } from "ag-grid-react";
import { getQ6Data } from "@/features/query/query/querySlice";
import { Button, MenuItem, Select, TextField } from "@mui/material";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
import Q6ReportTable from "@/table/query/Q6ReportTable";
import { showToast } from "@/utils/toasterContext";

const Q6Statement: React.FC = () => {
  const [input, setInput] = useState("");
  const [deviceType, setDeviceType] = useState<string>("");
  const { q6StatementLoading, q6Statement } = useAppSelector((state) => state.query);
  const dispatch = useAppDispatch();
  const gridRef = useRef<AgGridReact<any>>(null);

  const onBtExport = useCallback(() => {
    gridRef.current!.api.exportDataAsExcel();
  }, []);

  const canSearch = !!input && !!deviceType;
  const canExport = !!q6Statement && q6Statement.length > 0;

  const handleSearch = () => {
    if (input && deviceType) {
      dispatch(getQ6Data({ id: input, type: deviceType }));
    } else {
      showToast("Please enter IMEI or Serial Number and Device Type", "error");
    }
  };

  const deviceInfo = [
    { label: "IMEI", value: q6Statement?.[0]?.imei },
    { label: "Serial No.", value: q6Statement?.[0]?.serial },
    { label: "Model Name", value: q6Statement?.[0]?.name },
    { label: "Manufacturing Month", value: q6Statement?.[0]?.manufacturingMonth },
  ];

  return (
    <div className="h-[calc(100vh-100px)] bg-white flex overflow-hidden">
      <ReportSidePanel
        code="Q6"
        title="Device Statement"
        subtitle="Full transaction history of a device"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleSearch, disabled: !canSearch, loading: q6StatementLoading },
          { label: "Export to Excel", icon: <Icons.download fontSize="small" />, onClick: onBtExport, disabled: !canExport },
        ]}
        footer={
          <>
            <MuiTooltip title={canExport ? "Export results to Excel" : "Search first to export"} placement="top">
              <span>
                <Button variant="outlined" disabled={!canExport} onClick={onBtExport} startIcon={<Icons.download fontSize="small" />}>
                  Export
                </Button>
              </span>
            </MuiTooltip>
            <LoadingButton
              loadingPosition="start"
              onClick={handleSearch}
              disabled={!canSearch}
              loading={q6StatementLoading}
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
          <Select
            size="small"
            fullWidth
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
            <MenuItem value="swipe">Swipe Machine</MenuItem>
          </Select>
        </ReportField>
        <ReportField label="IMEI / Serial Number" required hint={deviceType === "soundbox" ? "Up to 15 characters" : undefined}>
          <TextField
            size="small"
            fullWidth
            placeholder="Enter IMEI or serial no."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                if (input) {
                  dispatch(getQ6Data({ id: input, type: deviceType }));
                }
              }
            }}
            inputProps={{ maxLength: deviceType === "soundbox" ? 15 : undefined }}
          />
        </ReportField>

        {q6Statement && (
          <div className="rounded-lg border border-neutral-200 overflow-hidden">
            <div className="px-[14px] py-[10px] bg-neutral-50 border-b border-neutral-200 text-[12px] font-semibold uppercase tracking-wide text-slate-500">
              Device Info
            </div>
            <dl className="divide-y divide-neutral-100">
              {deviceInfo.map(({ label, value }) => (
                <div key={label} className="px-[14px] py-[10px] flex items-start justify-between gap-[12px]">
                  <dt className="text-[13px] text-slate-500 shrink-0">{label}</dt>
                  <dd className="text-[13px] font-medium text-slate-700 text-right break-all">{value || "--"}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </ReportSidePanel>
      <div className="flex-1 min-w-0">
        <Q6ReportTable gridRef={gridRef} deviceType={deviceType} />
      </div>
    </div>
  );
};

export default Q6Statement;
