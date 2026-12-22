import React, { RefObject, useMemo } from "react";
import { ColDef, ColGroupDef } from "@ag-grid-community/core";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import { AgGridReact } from "@ag-grid-community/react";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import { useAppSelector } from "@/hooks/useReduxHook";
import {
  leftAlignedColumn,
  rightAlignedCellStyle,
  rightAlignedColumn,
} from "@/utils/agGridAlignUtils";
import {
  R26_GRID_CLASS,
  r26DefaultColDef,
  r26ExcelStyles,
  totalRowClass,
} from "./r26GridShared";

type Props = {
  gridRef: RefObject<AgGridReact<any>>;
};

const qcGroup = (label: string, prefix: "oqc" | "lqc"): ColGroupDef => ({
  headerName: label,
  headerClass: "justify-center",
  children: [
    { headerName: "Pass", field: `${prefix}_pass`, flex: 1, minWidth: 110, ...rightAlignedColumn },
    { headerName: "Rejected", field: `${prefix}_rej`, flex: 1, minWidth: 110, ...rightAlignedColumn },
    {
      headerName: "Total",
      field: `${prefix}_total`,
      flex: 1,
      minWidth: 110,
      ...rightAlignedColumn,
      cellStyle: { ...rightAlignedCellStyle, fontWeight: 600 },
    },
  ],
});

const columnDefs: (ColDef | ColGroupDef)[] = [
  { headerName: "Time", field: "time", flex: 1, minWidth: 140, pinned: "left", ...leftAlignedColumn },
  qcGroup("OQC", "oqc"),
  qcGroup("LQC", "lqc"),
];

const QcHourlyTable: React.FC<Props> = ({ gridRef }) => {
  const { qcHourlyReport, qcHourlyReportLoading } = useAppSelector(
    (state) => state.reportSummary,
  );

  // Merge the two hourly lists by time slot; the API's "Total" row is pinned at the bottom.
  const { rowData, pinnedBottomRowData } = useMemo(() => {
    const oqcRows: any[] = qcHourlyReport?.oqc?.hourly_report || [];
    const lqcRows: any[] = qcHourlyReport?.lqc?.hourly_report || [];
    const times: string[] = [];
    [...oqcRows, ...lqcRows].forEach((row) => {
      if (row?.time && !times.includes(row.time)) times.push(row.time);
    });
    const oqcBy = new Map(oqcRows.map((row) => [row.time, row]));
    const lqcBy = new Map(lqcRows.map((row) => [row.time, row]));
    const merged = times.map((time) => {
      const o = oqcBy.get(time);
      const l = lqcBy.get(time);
      return {
        time,
        oqc_pass: o?.pass ?? 0,
        oqc_rej: o?.rej ?? 0,
        oqc_total: o?.total ?? 0,
        lqc_pass: l?.pass ?? 0,
        lqc_rej: l?.rej ?? 0,
        lqc_total: l?.total ?? 0,
      };
    });
    return {
      rowData: merged.filter((row) => row.time !== "Total"),
      pinnedBottomRowData: merged.filter((row) => row.time === "Total"),
    };
  }, [qcHourlyReport]);

  return (
    <div className={R26_GRID_CLASS}>
      <AgGridReact
        ref={gridRef}
        loadingOverlayComponent={CustomLoadingOverlay}
        loading={qcHourlyReportLoading}
        overlayNoRowsTemplate={OverlayNoRowsTemplate}
        suppressCellFocus={true}
        rowData={rowData}
        columnDefs={columnDefs}
        defaultColDef={r26DefaultColDef}
        excelStyles={r26ExcelStyles}
        pinnedBottomRowData={pinnedBottomRowData}
        getRowClass={totalRowClass}
        pagination={false}
        enableCellTextSelection={true}
      />
    </div>
  );
};

export default QcHourlyTable;
