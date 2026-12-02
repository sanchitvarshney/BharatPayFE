import { Icons } from "@/components/icons";
import SelectMin, { MinType } from "@/components/reusable/SelectMin";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
import { LoadingButton } from "@mui/lab";
import { Button, MenuItem, Select, TextField } from "@mui/material";
import React, { useCallback, useRef, useState } from "react";
import dayjs, { Dayjs } from "dayjs";
import RangeSelect from "@/components/reusable/antSelecters/RangeSelect";
import { rangePresets } from "@/utils/rangePresets";
import Q5StatementTable from "@/table/query/Q5StatementTable";
import { AgGridReact } from "@ag-grid-community/react";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getQ5Data } from "@/features/query/query/querySlice";
import { showToast } from "@/utils/toasterContext";

const Q5Report: React.FC = () => {
  const dispatch = useAppDispatch();
  const { q5Data, q5DataLoading } = useAppSelector((state) => state.query);
  const [dateRange, setDateRange] = useState<{ from: Dayjs | null; to: Dayjs | null }>({
    from: null,
    to: null,
  });
  const [filter, setFilter] = useState<string>("min");
  const [min, setMin] = React.useState<MinType | null>(null);
  const [sim, setSim] = useState<string>("");
  const gridRef = useRef<AgGridReact<any>>(null);

  const handleDateChange = (dates: { from: Dayjs | null; to: Dayjs | null }) => {
    setDateRange(dates);
  };

  const onBtExport = useCallback(() => {
    gridRef.current!.api.exportDataAsExcel({
      sheetName: "Q5  ", // Set your desired sheet name here
    });
  }, []);

  const canSearch =
    (filter === "date" && !!dateRange.from && !!dateRange.to) ||
    (filter === "min" && !!min) ||
    (filter === "sim" && !!sim.trim());

  const handleSearch = () => {
    if (filter === "date") {
      if (dateRange.from && dateRange.to) {
        dispatch(getQ5Data({ type: "RANGE", data: `${dayjs(dateRange.from).format("DD-MM-YYYY")}-${dayjs(dateRange.to).format("DD-MM-YYYY")}` }));
      } else {
        showToast("Select search criteria", "error");
      }
    } else if (filter === "min") {
      if (min) {
        dispatch(getQ5Data({ type: "MIN", data: min.minNo || "" }));
      } else {
        showToast("Select the MIN", "error");
      }
    } else if (filter === "sim") {
      if (sim) {
        dispatch(getQ5Data({ type: "SIM", data: sim }));
      } else {
        showToast("Supply the SIM No.", "error");
      }
    }
  };

  return (
    <div className="h-[calc(100vh-100px)] bg-white flex overflow-hidden">
      <ReportSidePanel
        code="Q5"
        title="SIM MIN Statement"
        subtitle="Search by MIN, SIM number or date range"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleSearch, disabled: !canSearch, loading: q5DataLoading },
          { label: "Export to Excel", icon: <Icons.download fontSize="small" />, onClick: onBtExport, disabled: !q5Data },
        ]}
        footer={
          <>
            <MuiTooltip title={q5Data ? "Export results to Excel" : "Search first to export"} placement="top">
              <span>
                <Button variant="outlined" disabled={!q5Data} onClick={onBtExport} startIcon={<Icons.download fontSize="small" />}>
                  Export
                </Button>
              </span>
            </MuiTooltip>
            <LoadingButton
              onClick={handleSearch}
              disabled={!canSearch}
              loading={q5DataLoading}
              loadingPosition="start"
              startIcon={<Icons.search fontSize="small" />}
              variant="contained"
              disableElevation
            >
              Search
            </LoadingButton>
          </>
        }
      >
        <ReportField label="Search By">
          <Select size="small" fullWidth value={filter} onChange={(e) => setFilter(e.target.value)} sx={{ height: 40 }}>
            <MenuItem value={"min"}>MIN</MenuItem>
            <MenuItem value={"sim"}>SIM Number</MenuItem>
            <MenuItem value={"date"}>Date Range</MenuItem>
          </Select>
        </ReportField>
        {filter === "min" && (
          <ReportField label="MIN" required>
            <SelectMin size="small" label="Select MIN" value={min} onChange={(value) => setMin(value)} />
          </ReportField>
        )}
        {filter === "date" && (
          <ReportField label="Date Range" required>
            <RangeSelect
              className="!h-[40px] !border !rounded-md w-full"
              value={dateRange}
              onChange={handleDateChange}
              disabledDate={(current) => (current ? current > dayjs() : false)}
              format="DD/MM/YYYY"
              presets={rangePresets}
              placeholder={["Start date", "End date"]}
            />
          </ReportField>
        )}
        {filter === "sim" && (
          <ReportField label="SIM Number" required>
            <TextField
              size="small"
              fullWidth
              value={sim}
              onChange={(e) => setSim(e.target.value)}
              placeholder="Enter SIM no."
              onKeyDown={(e) => {
                if (e.key === "Enter" && canSearch) handleSearch();
              }}
            />
          </ReportField>
        )}
      </ReportSidePanel>
      <div className="flex-1 min-w-0">
        <Q5StatementTable gridRef={gridRef} />
      </div>
    </div>
  );
};

export default Q5Report;
