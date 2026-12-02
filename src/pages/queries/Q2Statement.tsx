import React, { useCallback, useEffect, useRef, useState } from "react";
import { DatePicker } from "antd";
import dayjs, { Dayjs } from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getQ2Data } from "@/features/query/query/querySlice";
import Q2ReportTable from "@/table/query/Q2ReportTable";
import { getPertCodesync } from "@/features/production/MaterialRequestWithoutBom/MRRequestWithoutBomSlice";
import { RowData } from "@/features/query/query/queryType";
import { AgGridReact } from "@ag-grid-community/react";
import { FormControl, IconButton, MenuItem, Select } from "@mui/material";
import SelectComponent, { ComponentType } from "@/components/reusable/SelectComponent";
import SelectLocation, { LocationType } from "@/components/reusable/SelectLocation";
import LoadingButton from "@mui/lab/LoadingButton";
import { showToast } from "@/utils/toasterContext";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import { Icons } from "@/components/icons";
import { rangePresets } from "@/utils/rangePresets";
import { formatNumber } from "@/utils/numberFormatUtils";
import { useSocketContext } from "@/components/context/SocketContext";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
dayjs.extend(customParseFormat);

const { RangePicker } = DatePicker;

const InfoRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex items-start justify-between gap-[12px] py-[6px] text-[13px]">
    <span className="text-slate-500 shrink-0">{label}</span>
    <span className="font-medium text-slate-700 text-right break-words min-w-0">{value}</span>
  </div>
);

const Q2Statement: React.FC = () => {
  const { emitDownloadQ2Report } = useSocketContext();
  const [date, setDate] = useState<{ from: Dayjs | null; to: Dayjs | null }>({
    from: null,
    to: null,
  });
  const [filterType, setFilterType] = useState<string>("DATE");
  const gridRef = useRef<AgGridReact<RowData>>(null);
  const dispatch = useAppDispatch();
  const { q2Data, getQ2DataLading } = useAppSelector((state) => state.query);
  const [value, setValue] = useState<ComponentType | null>(null);
  const [location, setLocation] = useState<LocationType | null>(null);
  const [pageSize, setPageSize] = useState(20);

  const handleDateChange = (range: [Dayjs | null, Dayjs | null] | null) => {
    if (range) {
      setDate({ from: range[0], to: range[1] });
    } else {
      setDate({ from: null, to: null });
    }
  };

  const onBtExport = useCallback(() => {
    gridRef.current!.api.exportDataAsExcel();
  }, []);

  useEffect(() => {
    dispatch(getPertCodesync(null));
  }, []);

  const dateParam = () => (date ? `${dayjs(date.from).format("DD-MM-YYYY")}_to_${dayjs(date.to).format("DD-MM-YYYY")}` : null);

  const canSearch = !!value && (filterType === "DATE" ? !!date.from && !!date.to : !!location);
  const hasData = !!q2Data && q2Data.body.length > 0;

  const handleSearch = () => {
    if (value && (date || location)) {
      dispatch(
        getQ2Data({
          date: dateParam(),
          value: value.id,
          location: location ? location.id : null,
          page: 1,
          limit: pageSize,
        })
      );
    } else {
      showToast("Please select required fields", "error");
    }
  };

  const handleDownload = () => {
    if (value && (date || location)) {
      emitDownloadQ2Report({
        date: dateParam(),
        data: value.id,
        location: location ? location.id : null,
        type: filterType.toLowerCase(),
      });
    } else {
      showToast("Please select required fields", "error");
    }
  };

  return (
    <div className="bg-white h-[calc(100vh-100px)] flex overflow-hidden">
      <ReportSidePanel
        code="Q2"
        title="Raw Material Stocks"
        subtitle="Part movement by date or location"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleSearch, disabled: !canSearch, loading: getQ2DataLading },
          { label: "Download", icon: <Icons.download fontSize="small" />, onClick: handleDownload, disabled: !canSearch },
          { label: "Export current page", icon: <Icons.download fontSize="small" />, onClick: onBtExport, disabled: !hasData },
        ]}
        footer={
          <>
            <div className="flex items-center gap-[6px]">
              <MuiTooltip title="Download full report as Excel" placement="top">
                <span>
                  <LoadingButton
                    variant="outlined"
                    disabled={!canSearch}
                    onClick={handleDownload}
                    startIcon={<Icons.download fontSize="small" />}
                  >
                    Download
                  </LoadingButton>
                </span>
              </MuiTooltip>
              <MuiTooltip title="Export current page to Excel" placement="top">
                <span>
                  <IconButton size="small" color="primary" disabled={!hasData} onClick={onBtExport} aria-label="Export current page">
                    <Icons.download fontSize="small" />
                  </IconButton>
                </span>
              </MuiTooltip>
            </div>
            <LoadingButton
              variant="contained"
              disableElevation
              loadingPosition="start"
              loading={getQ2DataLading}
              disabled={!canSearch}
              onClick={handleSearch}
              startIcon={<Icons.search fontSize="small" />}
            >
              Search
            </LoadingButton>
          </>
        }
      >
        <ReportField label="Filter By">
          <FormControl fullWidth size="small">
            <Select value={filterType} onChange={(e) => setFilterType(e.target.value)} sx={{ height: 40 }}>
              <MenuItem value="DATE">Date</MenuItem>
              <MenuItem value="LOCATION">Location</MenuItem>
            </Select>
          </FormControl>
        </ReportField>
        <ReportField label="Part" required>
          <SelectComponent value={value} onChange={(e) => setValue(e)} label="Select part" />
        </ReportField>
        {filterType === "DATE" ? (
          <ReportField label="Date Range" required>
            <RangePicker
              className="w-full h-[40px]"
              presets={rangePresets}
              onChange={handleDateChange}
              disabledDate={(current) => current && current > dayjs()}
              placeholder={["Start date", "End date"]}
              value={date.from && date.to ? [date.from, date.to] : null}
              format="DD/MM/YYYY"
            />
          </ReportField>
        ) : (
          <ReportField label="Location" required>
            <SelectLocation value={location} onChange={(e) => setLocation(e)} label="Select location" />
          </ReportField>
        )}

        {q2Data && (
          <>
            <div className="rounded-lg border border-neutral-200 px-[14px] py-[10px]">
              <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-500 mb-[4px]">Part Info</p>
              <div className="divide-y divide-neutral-100">
                <InfoRow label="Name" value={q2Data?.head?.name || "--"} />
                <InfoRow label="Part Code" value={q2Data?.head?.code || "--"} />
                <InfoRow label="UOM" value={q2Data?.head?.uom || "--"} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-[10px]">
              <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-[12px] py-[10px]">
                <p className="text-[12px] text-cyan-700">Opening Qty</p>
                <p className="text-[18px] font-semibold text-cyan-900">{formatNumber(q2Data?.head?.openingQty) || "--"}</p>
              </div>
              <div className="rounded-lg border border-green-200 bg-green-50 px-[12px] py-[10px]">
                <p className="text-[12px] text-green-700">Closing Qty</p>
                <p className="text-[18px] font-semibold text-green-900">{formatNumber(q2Data?.head?.closingQty) || "--"}</p>
              </div>
            </div>
          </>
        )}
      </ReportSidePanel>

      <div className="flex-1 min-w-0">
        <Q2ReportTable
          gridRef={gridRef}
          pageSize={pageSize}
          handlePageChange={(page: number) => {
            if (value && (date || location)) {
              dispatch(
                getQ2Data({
                  date: dateParam(),
                  value: value.id,
                  location: location ? location.id : null,
                  page: page,
                  limit: pageSize,
                })
              );
            }
          }}
          handlePageSizeChange={(newPageSize: number) => {
            setPageSize(newPageSize);
            if (value && (date || location)) {
              dispatch(
                getQ2Data({
                  date: dateParam(),
                  value: value.id,
                  location: location ? location.id : null,
                  page: 1,
                  limit: newPageSize,
                })
              );
            }
          }}
        />
      </div>
    </div>
  );
};

export default Q2Statement;
