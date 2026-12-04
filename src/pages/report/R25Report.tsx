import React, { useRef, useState } from "react";
import { DatePicker } from "antd";
import customParseFormat from "dayjs/plugin/customParseFormat";
import dayjs, { Dayjs } from "dayjs";
import R25ReportTable from "@/table/report/R25ReportTable";
import { AgGridReact } from "@ag-grid-community/react";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getr25Report } from "@/features/report/report/reportSlice";
import LoadingButton from "@mui/lab/LoadingButton";
import { showToast } from "@/utils/toasterContext";
import { rangePresets } from "@/utils/rangePresets";
import { Icons } from "@/components/icons";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";

dayjs.extend(customParseFormat);
const { RangePicker } = DatePicker;

const R25Report: React.FC = () => {
  const dispatch = useAppDispatch();
  const { r25reportLoading } = useAppSelector((state) => state.report);
  const [date, setDate] = useState<{ from: Dayjs | null; to: Dayjs | null }>({
    from: null,
    to: null,
  });

  const gridRef = useRef<AgGridReact<any>>(null);

  const handleDateChange = (range: [Dayjs | null, Dayjs | null] | null) => {
    if (range) {
      setDate({ from: range[0], to: range[1] });
    } else {
      setDate({ from: null, to: null });
    }
  };
  const handleFetchR25Report = () => {
    if (!date.from || !date.to) {
      showToast("Select date range", "error");
    } else {
      dispatch(
        getr25Report({
          from: dayjs(date.from).format("DD-MM-YYYY"),
          to: dayjs(date.to).format("DD-MM-YYYY"),
        }),
      );
    }
  };

  return (
    <div className="bg-white h-[calc(100vh-100px)] flex overflow-hidden">
      <ReportSidePanel
        code="R24"
        title="Physical Inventory Report"
        subtitle="Filter by date range"
        railActions={[
          { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleFetchR25Report, disabled: !date.from || !date.to, loading: r25reportLoading },
        ]}
        footer={
          <>
            <LoadingButton
              variant="contained"
              disableElevation
              startIcon={<Icons.search fontSize="small" />}
              loadingPosition="start"
              loading={r25reportLoading}
              disabled={!date.from || !date.to}
              onClick={handleFetchR25Report}
            >
              Search
            </LoadingButton>
          </>
        }
      >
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
      </ReportSidePanel>

      <div className="flex-1 min-w-0">
        <R25ReportTable gridRef={gridRef} />
      </div>
    </div>
  );
};

export default R25Report;
