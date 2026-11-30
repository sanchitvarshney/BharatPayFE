import React, { useRef, useState } from "react";
import { DatePicker } from "antd";
import dayjs, { Dayjs } from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getr6Report } from "@/features/report/report/reportSlice";
import { AgGridReact } from "@ag-grid-community/react";
import LoadingButton from "@mui/lab/LoadingButton";
import SearchIcon from "@mui/icons-material/Search";
import { MenuItem, Select, TextField } from "@mui/material";
import { showToast } from "@/utils/toasterContext";
import { Icons } from "@/components/icons";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
import R6reportTable from "@/table/report/R6reportTable";
import { rangePresets } from "@/utils/rangePresets";
import { useSocketContext } from "@/components/context/SocketContext";

const R6Report: React.FC = () => {
  const [type, setType] = useState<string>("min");
  const [moduleType, setModuleType] = useState<string>("STORE-INWARD");
  const [min, setMin] = useState<string>("");
  const [date, setDate] = useState<{ from: Dayjs | null; to: Dayjs | null }>({
    from: null,
    to: null,
  });
  const [pageSize, setPageSize] = useState<number>(20);
  const dispatch = useAppDispatch();
  dayjs.extend(customParseFormat);
  const { r6ReportLoading, r6Report } = useAppSelector((state) => state.report);
  const gridRef = useRef<AgGridReact<any>>(null);
  const { RangePicker } = DatePicker;
  const { emitR6DispatchReport, isConnected } = useSocketContext();

  const onBtExport = () => {
    if (type === "min") {
      emitR6DispatchReport({
        type: "MINNO",
        data: min,
        module: moduleType
      });
    } else {
      emitR6DispatchReport({
        type: type === "date" ? "DATE" : type,
        startDate: date.from?.format("DD-MM-YYYY") || "",
        endDate: date.to?.format("DD-MM-YYYY") || "",
        module: moduleType
      });
    }
  };

  const handlePageChange = (page: number) => {
    if (type === "date") {
      dispatch(
        getr6Report({
          type: "DATE",
          from: dayjs(date.from).format("DD-MM-YYYY"),
          to: dayjs(date.to).format("DD-MM-YYYY"),
          data: "",
          page: page,
          limit: pageSize,
          module: moduleType
        })
      );
    } else {
      dispatch(
        getr6Report({
          type: "MINNO",
          data: min,
          from: "",
          to: "",
          page: page,
          limit: pageSize,
          module: moduleType
        })
      );
    }
  };

  const handlePageSizeChange = (pageSize: number) => {
    setPageSize(pageSize);
    if (type === "date") {
      dispatch(
        getr6Report({
          type: "DATE",
          from: dayjs(date.from).format("DD-MM-YYYY"),
          to: dayjs(date.to).format("DD-MM-YYYY"),
          data: "",
          page: 1,
          limit: pageSize,
          module: moduleType,
        })
      );
    } else {
      dispatch(
        getr6Report({
          type: "MINNO",
          data: min,
          from: "",
          to: "",
          page: 1,
          limit: pageSize,
module: moduleType

        })
      );
    }
  };

  const canSearch = type === "min" ? !!min : !!date.from && !!date.to;
  const downloadDisabled = type === "min" ? !r6Report || !min : !isConnected || !date.from || !date.to;
  const handleSearch = () => {
    if (type === "date") {
      if (!date.from || !date.to) {
        showToast("Please select date range", "error");
        return;
      }
      dispatch(
        getr6Report({
          type: "DATE",
          from: dayjs(date.from).format("DD-MM-YYYY"),
          to: dayjs(date.to).format("DD-MM-YYYY"),
          data: "",
          page: 1,
          limit: pageSize,
          module: moduleType,
        })
      );
    } else if (type === "min") {
      if (!min) {
        showToast("Please enter MIN", "error");
        return;
      }
      dispatch(
        getr6Report({
          type: "MINNO",
          data: min,
          from: "",
          to: "",
          page: 1,
          limit: pageSize,
          module: moduleType,
        })
      );
    }
  };

  return (
    <>
      <div className="bg-white h-[calc(100vh-100px)] flex overflow-hidden">
        <ReportSidePanel
          code="R6"
          title="Raw MIN Report"
          subtitle="Search raw material inwards by MIN or date"
          railActions={[
            { label: "Search", icon: <SearchIcon fontSize="small" />, onClick: handleSearch, disabled: !canSearch, loading: r6ReportLoading },
            { label: "Download", icon: <Icons.download fontSize="small" />, onClick: onBtExport, disabled: downloadDisabled },
          ]}
          footer={
            <>
              <MuiTooltip title={isConnected ? "Download full report as Excel" : "Download unavailable: not connected"} placement="top">
                <span>
                  <LoadingButton
                    variant="outlined"
                    disabled={downloadDisabled}
                    onClick={() => onBtExport()}
                    startIcon={<Icons.download fontSize="small" />}
                  >
                    Download
                  </LoadingButton>
                </span>
              </MuiTooltip>
              <LoadingButton
                loadingPosition="start"
                loading={r6ReportLoading}
                disabled={!canSearch}
                variant="contained"
                disableElevation
                startIcon={<SearchIcon fontSize="small" />}
                onClick={handleSearch}
              >
                Search
              </LoadingButton>
            </>
          }
        >
          <ReportField label="Inward Type">
            <Select size="small" fullWidth value={moduleType} onChange={(e) => setModuleType(e.target.value)} sx={{ height: 40 }}>
              {[
                { value: "STORE-INWARD", label: "Store", isDisabled: false },
                { value: "OTHERS", label: "Others", isDisabled: false },
              ].map((item) => (
                <MenuItem disabled={item.isDisabled} value={item.value} key={item.value}>
                  {item.label}
                </MenuItem>
              ))}
            </Select>
          </ReportField>
          <ReportField label="Search Type">
            <Select size="small" fullWidth value={type} onChange={(e) => setType(e.target.value)} sx={{ height: 40 }}>
              {[
                { value: "min", label: "MIN", isDisabled: false },
                { value: "date", label: "Date", isDisabled: false },
                { value: "serial", label: "Serial", isDisabled: true },
                { value: "sim", label: "SIM Availibility", isDisabled: true },
                { value: "docType", label: "Doc Type", isDisabled: true },
                { value: "sku", label: "SKU", isDisabled: true },
              ].map((item) => (
                <MenuItem disabled={item.isDisabled} value={item.value} key={item.value}>
                  {item.label}
                </MenuItem>
              ))}
            </Select>
          </ReportField>
          {type === "date" && (
            <ReportField label="Date Range" required>
              <RangePicker
                placement="bottomRight"
                className="w-full h-[40px]"
                format="DD-MM-YYYY"
                disabledDate={(current) => current && current > dayjs()}
                placeholder={["Start date", "End date"]}
                value={date.from && date.to ? [date.from, date.to] : null}
                onChange={(range: [Dayjs | null, Dayjs | null] | null) => {
                  if (range) {
                    setDate({ from: range[0], to: range[1] });
                  } else {
                    setDate({ from: null, to: null });
                  }
                }}
                presets={rangePresets}
              />
            </ReportField>
          )}
          {type === "min" && (
            <ReportField label="MIN Number" required>
              <TextField size="small" fullWidth placeholder="Enter MIN" value={min} onChange={(e) => setMin(e.target.value)} />
            </ReportField>
          )}
        </ReportSidePanel>

        <div className="flex-1 min-w-0">
          <R6reportTable
            gridRef={gridRef}
            handlePageChange={handlePageChange}
            handlePageSizeChange={handlePageSizeChange}
            pageSize={pageSize}
          />
        </div>
      </div>
    </>
  );
};

export default R6Report;
