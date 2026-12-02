import { Icons } from "@/components/icons";
import SelectComponent, { ComponentType } from "@/components/reusable/SelectComponent";
import { getQ3DatA } from "@/features/query/query/querySlice";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { showToast } from "@/utils/toasterContext";
import Q3ReportTable from "@/table/query/Q3ReportTable";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import { LoadingButton } from "@mui/lab";
import { TextField } from "@mui/material";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider";
import dayjs, { Dayjs } from "dayjs";
import React from "react";
import * as XLSX from "xlsx";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";

const InfoRow: React.FC<{ label: string; value: React.ReactNode }> = ({ label, value }) => (
  <div className="flex items-start justify-between gap-[12px] py-[6px] text-[13px]">
    <span className="text-slate-500 shrink-0">{label}</span>
    <span className="font-medium text-slate-700 text-right break-words min-w-0">{value ?? "--"}</span>
  </div>
);

const Q3query: React.FC = () => {
  const [component, setComponent] = React.useState<ComponentType | null>(null);
  const [date, setDate] = React.useState<Dayjs | null>(dayjs());
  const dispatch = useAppDispatch();
  const { q3data, q3DataLoading } = useAppSelector((state) => state.query);

  const handleDownloadExcel = () => {
    if (!q3data) return;

    const total = q3data.locationQty.reduce(
      (sum: number, item: any) => sum + Number(item.closeQty),
      0,
    );

    const summaryRows = [
      ["Date", date?.format("DD-MM-YYYY") || ""],
      ["Total", total],
      ["Part Code", q3data.component?.partCode || ""],
      ["Name", q3data.component?.name || ""],
      ["Unit", q3data.component?.uom || ""],
    ];

    const tableHeader = [
      "Location",
      "Opening Balance",
      "Inward",
      "Outward",
      "Closing Balance",
    ];
    const tableRows = q3data.locationQty.map((item: any) => [
      item.locationName,
      item.openingBalance,
      item.totalIn,
      item.totalOut,
      item.closeQty,
    ]);

    const worksheet = XLSX.utils.aoa_to_sheet([
      ...summaryRows,
      [],
      tableHeader,
      ...tableRows,
    ]);
    worksheet["!cols"] = [
      { wch: 30 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
      { wch: 18 },
    ];

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Q3 Report");
    XLSX.writeFile(
      workbook,
      `Q3_Report_${dayjs(date).format("DD-MM-YYYY")}.xlsx`,
    );
  };

  const canSearch = !!date && !!component;

  const handleSearch = () => {
    if (!date) showToast("Please select date", "error");
    if (!component) showToast("Please select component", "error");
    dispatch(getQ3DatA({ date: dayjs(date).format("DD-MM-YYYY"), comp: component?.id || "" }));
  };

  const total = q3data?.locationQty.reduce((sum, item) => sum + Number(item.closeQty), 0);

  return (
    <div className="h-[calc(100vh-100px)] bg-white flex overflow-hidden">
      <ReportSidePanel
        code="Q3"
        title="Component Stocks"
        subtitle="Component stock by location till a date"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleSearch, disabled: !canSearch, loading: q3DataLoading },
          { label: "Download Excel", icon: <Icons.download fontSize="small" />, onClick: handleDownloadExcel, disabled: !q3data },
        ]}
        footer={
          <>
            <MuiTooltip title={q3data ? "Download result as Excel" : "Search first to download"} placement="top">
              <span>
                <LoadingButton
                  disabled={!q3data}
                  onClick={handleDownloadExcel}
                  startIcon={<Icons.download fontSize="small" />}
                  variant="outlined"
                >
                  Excel
                </LoadingButton>
              </span>
            </MuiTooltip>
            <LoadingButton
              loadingPosition="start"
              loading={q3DataLoading}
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
        <ReportField label="Component" required>
          <SelectComponent value={component} onChange={setComponent} />
        </ReportField>
        <ReportField label="Till Date" required>
          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <DatePicker
              format="DD-MM-YYYY"
              slots={{ textField: TextField }}
              maxDate={dayjs()}
              slotProps={{ textField: { variant: "outlined", size: "small" } }}
              value={date}
              onChange={(value) => setDate(value)}
              sx={{ width: "100%" }}
              name="startDate"
            />
          </LocalizationProvider>
        </ReportField>

        {q3data && (
          <>
            <div className="rounded-lg border border-cyan-200 bg-cyan-50 px-[12px] py-[10px]">
              <p className="text-[12px] text-cyan-700">Total closing stock</p>
              <p className="text-[20px] font-semibold text-cyan-900">{total}</p>
            </div>
            <div className="rounded-lg border border-neutral-200 px-[14px] py-[10px]">
              <p className="text-[12px] font-semibold uppercase tracking-wide text-slate-500 mb-[4px]">Component Info</p>
              <div className="divide-y divide-neutral-100">
                <InfoRow label="Part Code" value={q3data?.component?.partCode} />
                <InfoRow label="Name" value={q3data?.component?.name} />
                <InfoRow label="Unit" value={q3data?.component?.uom} />
              </div>
            </div>
          </>
        )}
      </ReportSidePanel>

      <div className="flex-1 min-w-0">
        {q3data ? (
          <Q3ReportTable />
        ) : (
          <div className="flex flex-col items-center justify-center w-full h-full gap-[12px] text-center px-[20px]">
            <img src="/search.webp" alt="" className="w-[240px] opacity-50" />
            <p className="text-[15px] font-semibold text-slate-600">No results yet</p>
            <p className="text-[13px] text-slate-500 max-w-[360px]">Select a component and a till date, then click Search.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Q3query;
