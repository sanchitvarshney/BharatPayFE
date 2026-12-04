import React, { useState} from "react";
import dayjs, { Dayjs } from "dayjs";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import LoadingButton from "@mui/lab/LoadingButton";
import { getWrongDeviceReport } from "@/features/report/report/reportSlice";
import { DatePicker } from "antd";
import { MenuItem, Select } from "@mui/material";
import { Icons } from "@/components/icons";
import { rangePresets } from "@/utils/rangePresets";
import RangeSelect from "@/components/reusable/antSelecters/RangeSelect";
import R9ReportTable from "@/table/report/R9ReportTable";
import { showToast } from "@/utils/toasterContext";
import { getr9Report } from "@/features/report/report/reportSlice";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
import WrongDeviceTable from "@/table/report/WrongDeviceTable";
import { useSocketContext } from "@/components/context/SocketContext";
const { RangePicker } = DatePicker;

const R9Report: React.FC = () => {
  const [partner, setpartner] = useState<string>("eCOM");
  const [isWrongDevice, setIsWrongDevice] = useState<boolean>(false);
  const [wrongDevicePartner, setWrongDevicePartner] = useState<string>("eCOM");
  const {emitDeviceInwardReport,emitWrongDeviceReport,isConnected} = useSocketContext();
  const [dateRange, setDateRange] = useState<{
    from: Dayjs | null;
    to: Dayjs | null;
  }>({
    from: null,
    to: null,
  });
  const [reportDate, setReportDate] = useState<{
    from: Dayjs | null;
    to: Dayjs | null;
  }>({
    from: null,
    to: null,
  });
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(20);
  const dispatch = useAppDispatch();
  const {
    r9ReportLoading,
    wrongDeviceReportLoading,
  } = useAppSelector((state) => state.report);
  const handleDateChange = (dates: {
    from: Dayjs | null;
    to: Dayjs | null;
  }) => {
    setDateRange(dates);
  };

  // const onBtExport = useCallback(() => {
  //   mainR1Report &&
  //     gridRef.current!.api.exportDataAsExcel({
  //       sheetName: "R1 Report", // Set your desired sheet name here
  //     });
  // }, [mainR1Report]);

const handleExport =()=>{
  if (dateRange.from && dateRange.to && partner) {
    emitDeviceInwardReport({
        fromDt: dayjs(dateRange.from).format("YYYY-MM-DD"),
        toDt: dayjs(dateRange.to).format("YYYY-MM-DD"),
        partner: partner,
      })
  }
}
const exportWrongDeviceData =()=>{
  if (reportDate.from && reportDate.to && wrongDevicePartner) {
    emitWrongDeviceReport({
        fromDate: dayjs(reportDate.from).format("DD-MM-YYYY"),
        toDate: dayjs(reportDate.to).format("DD-MM-YYYY"),
        deliveryPartner: wrongDevicePartner,
      })
  }
}

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    if (dateRange.from && dateRange.to && partner) {
      dispatch(
        getr9Report({
          from: dayjs(dateRange.from).format("YYYY-MM-DD"),
          to: dayjs(dateRange.to).format("YYYY-MM-DD"),
          partner: partner,
          page: page,
          limit: pageSize,
        })
      );
    }
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when changing page size
    if (dateRange.from && dateRange.to && partner) {
      dispatch(
        getr9Report({
          from: dayjs(dateRange.from).format("YYYY-MM-DD"),
          to: dayjs(dateRange.to).format("YYYY-MM-DD"),
          partner: partner,
          page: 1,
          limit: newPageSize,
        })
      );
    }
  };

  const handleWrongDevicePageChange = (page: number) => {
    setCurrentPage(page);
    if (reportDate.from && reportDate.to && partner) {
      dispatch(
        getWrongDeviceReport({
          type: wrongDevicePartner,
          from: dayjs(reportDate.from).format("DD-MM-YYYY"),
          to: dayjs(reportDate.to).format("DD-MM-YYYY"),
          page: page,
          limit: pageSize,
        })
      );
    }
  };

  const handleWrongDevicePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when changing page size
    if (reportDate.from && reportDate.to && partner) {
      dispatch(
        getWrongDeviceReport({
          type: wrongDevicePartner,
          from: dayjs(reportDate.from).format("DD-MM-YYYY"),
          to: dayjs(reportDate.to).format("DD-MM-YYYY"),
          page: 1,
          limit: newPageSize,
        })
      );
    }
  };

  const searchDeviceMin = () => {
    setIsWrongDevice(false);
    if (!dateRange.from && !dateRange.to) {
      showToast("Please select a date range", "error");
    } else if (!partner) {
      showToast("Please select a partner", "error");
    } else {
      setCurrentPage(1); // Reset to first page on new search
      dispatch(
        getr9Report({
          from: dayjs(dateRange.from).format("YYYY-MM-DD"),
          to: dayjs(dateRange.to).format("YYYY-MM-DD"),
          partner: partner,
          page: 1,
          limit: pageSize,
        })
      );
    }
  };

  const canSearchWrongDevice = !!reportDate.from && !!reportDate.to && !!wrongDevicePartner;
  const searchWrongDevice = () => {
    if (wrongDevicePartner) {
      setIsWrongDevice(true);
      dispatch(
        getWrongDeviceReport({
          type: wrongDevicePartner,
          from: dayjs(reportDate.from).format("DD-MM-YYYY"),
          to: dayjs(reportDate.to).format("DD-MM-YYYY"),
          page: currentPage,
          limit: 20,
        })
      );
    } else {
      showToast("Please enter Partner", "error");
    }
  };

  return (
    <div className="flex bg-white h-[calc(100vh-100px)] overflow-hidden">
      <ReportSidePanel
        code="R9"
        title="Device MIN Report V2"
        subtitle="Device inwards and wrong device scans"
        railActions={
          isWrongDevice
            ? [
                { label: "Search wrong devices", icon: <Icons.search fontSize="small" />, onClick: searchWrongDevice, disabled: !canSearchWrongDevice, loading: wrongDeviceReportLoading },
                { label: "Download wrong devices", icon: <Icons.download fontSize="small" />, onClick: exportWrongDeviceData, disabled: !isConnected || !reportDate.from || !reportDate.to },
              ]
            : [
                { label: "Search device MIN", icon: <Icons.search fontSize="small" />, onClick: searchDeviceMin, disabled: !dateRange.from || !dateRange.to, loading: r9ReportLoading },
                { label: "Download device MIN", icon: <Icons.download fontSize="small" />, onClick: handleExport, disabled: !isConnected || !dateRange.from || !dateRange.to },
              ]
        }
      >
        <section
          className={`rounded-lg border p-[14px] flex flex-col gap-[14px] transition-colors ${
            !isWrongDevice ? "border-cyan-500 bg-cyan-50/40" : "border-neutral-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-semibold text-slate-700">Device MIN</span>
            {!isWrongDevice && (
              <span className="text-[11px] font-semibold text-cyan-700 bg-cyan-100 rounded-full px-[8px] py-[1px]">Showing</span>
            )}
          </div>
          <ReportField label="Date Range" required>
            <RangeSelect
              className="!h-[40px] !border !rounded-md"
              value={dateRange}
              onChange={handleDateChange}
              disabledDate={(current) => {
                return current ? current > dayjs() : false;
              }}
              format="DD/MM/YYYY"
              presets={rangePresets}
              placeholder={["Start date", "End date"]}
            />
          </ReportField>
          <ReportField label="Delivery Partner" required>
            <Select size="small" fullWidth value={partner} onChange={(e) => setpartner(e.target.value)} sx={{ height: 40 }}>
              {[
                  { value: "eKart", label: "eKart", isDisabled: false },
                  { value: "eCOM", label: "eCOM", isDisabled: false },
                  { value: "DTDC", label: "DTDC", isDisabled: false },
                  { value: "dVery", label: "dVery", isDisabled: false },
                  { value: "XPRESSBEES", label: "XpressBees", isDisabled: false },
                  { value: "NANDAN", label: "Nandan", isDisabled: false },
                  { value: "ALL", label: "All", isDisabled: false },
                ].map((item) => (
                <MenuItem disabled={item.isDisabled} value={item.value} key={item.value}>
                  {item.label}
                </MenuItem>
              ))}
            </Select>
          </ReportField>
          <div className="flex items-center justify-between gap-[10px] pt-[2px]">
            <MuiTooltip title={isConnected ? "Download as Excel" : "Download unavailable: not connected"} placement="top">
              <span>
                <LoadingButton
                  variant="outlined"
                  size="small"
                  disabled={!isConnected || !dateRange.from || !dateRange.to}
                  onClick={handleExport}
                  startIcon={<Icons.download fontSize="small" />}
                >
                  Download
                </LoadingButton>
              </span>
            </MuiTooltip>
            <LoadingButton
              size="small"
              loading={r9ReportLoading}
              loadingPosition="start"
              disabled={!dateRange.from || !dateRange.to}
              startIcon={<Icons.search fontSize="small" />}
              variant="contained"
              disableElevation
              onClick={searchDeviceMin}
            >
              Search
            </LoadingButton>
          </div>
        </section>
        <section
          className={`rounded-lg border p-[14px] flex flex-col gap-[14px] transition-colors ${
            isWrongDevice ? "border-cyan-500 bg-cyan-50/40" : "border-neutral-200"
          }`}
        >
          <div className="flex items-center justify-between">
            <span className="text-[14px] font-semibold text-slate-700">Wrong Device</span>
            {isWrongDevice && (
              <span className="text-[11px] font-semibold text-cyan-700 bg-cyan-100 rounded-full px-[8px] py-[1px]">Showing</span>
            )}
          </div>
          <ReportField label="Date Range" required>
            <RangePicker
              placement="bottomRight"
              className="w-full h-[40px]"
              format="DD-MM-YYYY"
              disabledDate={(current) => current && current > dayjs()}
              placeholder={["Start date", "End date"]}
              value={reportDate.from && reportDate.to ? [reportDate.from, reportDate.to] : null}
              onChange={(range: [Dayjs | null, Dayjs | null] | null) => {
                if (range) {
                  setReportDate({ from: range[0], to: range[1] });
                } else {
                  setReportDate({ from: null, to: null });
                }
              }}
              presets={rangePresets}
            />
          </ReportField>
          <ReportField label="Delivery Partner" required>
            <Select size="small" fullWidth value={wrongDevicePartner} onChange={(e) => setWrongDevicePartner(e.target.value)} sx={{ height: 40 }}>
              {[
                  { value: "eKart", label: "eKart", isDisabled: false },
                  { value: "eCOM", label: "eCOM", isDisabled: false },
                  { value: "DTDC", label: "DTDC", isDisabled: false },
                  { value: "dVery", label: "dVery", isDisabled: false },
                  { value: "XPRESSBEES", label: "XpressBees", isDisabled: false },
                  { value: "NANDAN", label: "Nandan", isDisabled: false },
                  { value: "ALL", label: "All", isDisabled: false },
                ].map((item) => (
                <MenuItem disabled={item.isDisabled} value={item.value} key={item.value}>
                  {item.label}
                </MenuItem>
              ))}
            </Select>
          </ReportField>
          <div className="flex items-center justify-between gap-[10px] pt-[2px]">
            <MuiTooltip title={isConnected ? "Download as Excel" : "Download unavailable: not connected"} placement="top">
              <span>
                <LoadingButton
                  variant="outlined"
                  size="small"
                  disabled={!isConnected || !reportDate.from || !reportDate.to}
                  onClick={() => exportWrongDeviceData()}
                  startIcon={<Icons.download fontSize="small" />}
                >
                  Download
                </LoadingButton>
              </span>
            </MuiTooltip>
            <LoadingButton
              size="small"
              loading={wrongDeviceReportLoading}
              loadingPosition="start"
              disabled={!canSearchWrongDevice}
              variant="contained"
              disableElevation
              startIcon={<Icons.search fontSize="small" />}
              onClick={searchWrongDevice}
            >
              Search
            </LoadingButton>
          </div>
        </section>
      </ReportSidePanel>
      <div className="flex-1 min-w-0">
        {isWrongDevice ? (
          <WrongDeviceTable
            handlePageChange={handleWrongDevicePageChange}
            handlePageSizeChange={handleWrongDevicePageSizeChange}
            pageSize={pageSize}
          />
        ) : (
          <R9ReportTable
            handlePageChange={handlePageChange}
            handlePageSizeChange={handlePageSizeChange}
            pageSize={pageSize}
          />
        )}
      </div>
    </div>
  );
};

export default R9Report;
