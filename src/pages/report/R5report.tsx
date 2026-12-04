import React, { useCallback, useRef, useState } from "react";
import { DatePicker } from "antd";
import customParseFormat from "dayjs/plugin/customParseFormat";

import dayjs, { Dayjs } from "dayjs";
import { AgGridReact } from "@ag-grid-community/react";

import SelectSku, { DeviceType } from "@/components/reusable/SelectSku";
import { Divider, Drawer, MenuItem, Select } from "@mui/material";
import LoadingButton from "@mui/lab/LoadingButton";
import { showToast } from "@/utils/toasterContext";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getr5Report } from "@/features/report/report/reportSlice";
import IconButton from "@mui/material/IconButton";
import CloseIcon from "@mui/icons-material/Close";

import R5ReportTable from "@/table/report/R5ReportTable";
import R5ReportDetail from "@/table/report/R5ReportDetail";
import { rangePresets } from "@/utils/rangePresets";
import { Icons } from "@/components/icons";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";

dayjs.extend(customParseFormat);
const { RangePicker } = DatePicker;

// import * as XLSX from "xlsx";
import { useSocketContext } from "@/components/context/SocketContext";

// interface DataItem {
//   slNo: string;
//   insert_dt: string;
//   shipLabel: string;
//   shipToCity: string;
//   p_name: string;
//   imei: string;
//   nfc_enable: string | null;
//   iccid: string | null;
//   qr_url: string | null;
// }

// const downloadExcel = (data: DataItem[]): void => {
//   const columns = [
//     { header: "Date", field: "insert_dt" },
//     { header: "Shipment Label", field: "shipLabel" },
//     { header: "Shipment City", field: "shipToCity" },
//     { header: "Model Name", field: "p_name" },
//     { header: "IMEI/SR No.", field: "imei" },
//     { header: "SR No.", field: "imei" },
//     { header: "NFC Enable", field: "nfc_enable" },
//     { header: "SIM", field: "iccid" },
//     { header: "QR URL", field: "qr_url" },
//   ];

//   // Map data to match column headers
//   const formattedData = data?.map((item) => {
//     return columns.reduce((acc: Record<string, string>, col) => {
//       acc[col.header] = item[col.field as keyof DataItem] ?? ""; // Handle null/undefined values
//       return acc;
//     }, {});
//   });

//   // Create worksheet and workbook
//   const worksheet = XLSX.utils.json_to_sheet(formattedData);
//   const workbook = XLSX.utils.book_new();
//   XLSX.utils.book_append_sheet(workbook, worksheet, "Sheet1");

//   // Download the Excel file
//   XLSX.writeFile(workbook, "DisatchReport.xlsx");
// };
const R5report: React.FC = () => {
  const dispatch = useAppDispatch();
  const { r5reportLoading, r5reportDetail } = useAppSelector(
    (state) => state.report
  );
  const [filter, setFilter] = useState<string>("DATE");
  const [txn, setTxn] = useState<string>("");
  const [device, setDevice] = useState<DeviceType | null>(null);
  const [type, setType] = useState<string>("soundBox");
  const [date, setDate] = useState<{ from: Dayjs | null; to: Dayjs | null }>({
    from: null,
    to: null,
  });
  const [open, setOpen] = React.useState(false);
  const [pageSize, setPageSize] = useState<number>(20);
  const { emitR5DispatchReport,isConnected } = useSocketContext();

  const handleClose = () => {
    setOpen(false);
  };
  const gridRef = useRef<AgGridReact<any>>(null);

  const handleDateChange = (range: [Dayjs | null, Dayjs | null] | null) => {
    if (range) {
      setDate({ from: range[0], to: range[1] });
    } else {
      setDate({ from: null, to: null });
    }
  };
  const onBtExport = useCallback(() => {
    gridRef.current!.api.exportDataAsExcel({
      sheetName: "R5 Report", // Set your desired sheet name here
    });
  }, []);
  const onBtExportDetail = () => {
    emitR5DispatchReport({
      type: filter,
      productType: type,
      device: device?.id,
      from: date.from?.format("DD-MM-YYYY") || "",
      to: date.to?.format("DD-MM-YYYY") || "",
    });
  };

  const handlePageSizeChange = (pageSize: number) => {
    setPageSize(pageSize);
    if (filter === "DATE") {
      dispatch(
        getr5Report({
          type: type,
          from: dayjs(date.from).format("DD-MM-YYYY"),
          to: dayjs(date.to).format("DD-MM-YYYY"),
          page: 1,
          limit: pageSize,
          deviceType: type,
        })
      );
    } else {
      dispatch(
        getr5Report({
          type: "DEVICE",
          deviceType: type,
          device: device?.id,
          page: 1,
          limit: pageSize,
        })
      );
    }
  };

  const handlePageChange = (page: number) => {
    if (filter === "DATE") {
      dispatch(
        getr5Report({
          type: "DATE",
          from: dayjs(date.from).format("DD-MM-YYYY"),
          to: dayjs(date.to).format("DD-MM-YYYY"),
          page: page,
          limit: pageSize,
          deviceType: type,
        })
      );
    } else {
      dispatch(
        getr5Report({
          type: "DEVICE",
          deviceType: type,
          device: device?.id,
          page: page,
          limit: pageSize,
        })
      );
    }
  };
  const canSearch = filter === "DEVICE" ? !!device : !!date.from && !!date.to;
  const handleSearch = () => {
    if (filter === "DEVICE") {
      if (!device) {
        showToast("Please select a device", "error");
      } else {
        dispatch(
          getr5Report({
            type: "DEVICE",
            device: device?.id,
            deviceType: type,
            page: 1,
            limit: pageSize,
          })
        );
      }
    }
    if (filter === "DATE") {
      if (!date.from || !date.to) {
        showToast("Please select a date", "error");
      } else {
        dispatch(
          getr5Report({
            type: "DATE",
            from: dayjs(date.from).format("DD-MM-YYYY"),
            to: dayjs(date.to).format("DD-MM-YYYY"),
            deviceType: type,
            page: 1,
            limit: pageSize,
          })
        );
      }
    }
  };
  return (
    <>
      <Drawer anchor="right" open={open} onClose={handleClose}>
        <div className="h-[50px] min-w-[80vw] flex items-center justify-between px-[10px] gap-[5px] bg-neutral-50">
          <div className="flex items-center gap-[8px] text-[15px] font-semibold text-slate-700">
            <IconButton onClick={handleClose} size="small">
              <CloseIcon fontSize="small" />
            </IconButton>
            #{txn}
          </div>
          <MuiTooltip title="Export detail to Excel" placement="left">
            <span>
              <IconButton disabled={!r5reportDetail} onClick={onBtExport}>
                <Icons.download />
              </IconButton>
            </span>
          </MuiTooltip>
        </div>
        <Divider />
        <R5ReportDetail />
      </Drawer>
      <div className="bg-white h-[calc(100vh-100px)] flex overflow-hidden">
        <ReportSidePanel
          code="R5"
          title="Dispatch Report"
          subtitle="Filter dispatches by SKU or date range"
          railActions={[
            { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleSearch, disabled: !canSearch, loading: r5reportLoading },
            { label: "Download", icon: <Icons.download fontSize="small" />, onClick: onBtExportDetail, disabled: !isConnected },
          ]}
          footer={
            <>
              <MuiTooltip title={isConnected ? "Download full report as Excel" : "Download unavailable: not connected"} placement="top">
                <span>
                  <LoadingButton
                    variant="outlined"
                    disabled={!isConnected}
                    onClick={onBtExportDetail}
                    startIcon={<Icons.download fontSize="small" />}
                  >
                    Download
                  </LoadingButton>
                </span>
              </MuiTooltip>
              <LoadingButton
                loadingPosition="start"
                loading={r5reportLoading}
                disabled={!canSearch}
                variant="contained"
                disableElevation
                startIcon={<Icons.search fontSize="small" />}
                onClick={handleSearch}
              >
                Search
              </LoadingButton>
            </>
          }
        >
          <ReportField label="Device Type">
            <Select size="small" fullWidth value={type} onChange={(e) => setType(e.target.value)} sx={{ height: 40 }}>
              <MenuItem value={"soundBox"}>Sound Box</MenuItem>
              <MenuItem value={"swipeMachine"}>Swipe Machine</MenuItem>
            </Select>
          </ReportField>
          <ReportField label="Filter By">
            <Select size="small" fullWidth value={filter} onChange={(e) => setFilter(e.target.value)} sx={{ height: 40 }}>
              <MenuItem value={"DEVICE"}>SKU</MenuItem>
              <MenuItem value={"DATE"}>Date</MenuItem>
            </Select>
          </ReportField>
          {filter === "DEVICE" && (
            <ReportField label="SKU" required>
              <SelectSku varient="outlined" size="small" label="Select SKU" onChange={(e) => setDevice(e)} value={device} />
            </ReportField>
          )}
          {filter === "DATE" && (
            <ReportField label="Date Range" required>
              <RangePicker
                className="w-full h-[40px]"
                presets={rangePresets}
                onChange={handleDateChange}
                disabledDate={(current) => current && current > dayjs()}
                placeholder={["Start date", "End date"]}
                value={date.from && date.to ? [date.from, date.to] : null}
                format="DD-MM-YYYY"
              />
            </ReportField>
          )}
        </ReportSidePanel>

        <div className="flex-1 min-w-0">
          <R5ReportTable
            setTxn={setTxn}
            setOpen={setOpen}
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

export default R5report;
