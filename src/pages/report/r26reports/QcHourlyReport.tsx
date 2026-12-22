import React, { useRef } from "react";
import { AgGridReact } from "@ag-grid-community/react";
import { useAppSelector } from "@/hooks/useReduxHook";
import { showToast } from "@/utils/toasterContext";
import { getQcHourlyReport } from "@/features/report/report/reportSummarySlice";
import QcHourlyTable from "@/table/report/r26tabls/QcHourlyTable";
import ReportShell, { SummaryItem } from "@/components/report/r26/ReportShell";
import { useR26Report } from "@/components/report/r26/useR26Report";
import { formatNumber } from "@/components/report/r26/reportUtils";

const passRate = (s: any) =>
  Number(s?.total) > 0
    ? `${((Number(s.pass) / Number(s.total)) * 100).toFixed(1)}%`
    : "—";

const QcHourlyReport: React.FC = () => {
  const { qcHourlyReport, qcHourlyReportLoading } = useAppSelector(
    (state) => state.reportSummary,
  );
  const gridRef = useRef<AgGridReact<any>>(null);
  const { date, setRange, generate, meta, error, fileSuffix } = useR26Report(
    "qcHourly",
    getQcHourlyReport,
  );

  const oqc = qcHourlyReport?.oqc?.summary;
  const lqc = qcHourlyReport?.lqc?.summary;
  const hasRows =
    !!qcHourlyReport?.oqc?.hourly_report?.length ||
    !!qcHourlyReport?.lqc?.hourly_report?.length;

  const summaryItems: SummaryItem[] = [
    {
      label: "OQC · Pass / Rejected",
      value: `${formatNumber(oqc?.pass)} / ${formatNumber(oqc?.rej)}`,
      highlight: true,
    },
    { label: "OQC · Pass rate", value: passRate(oqc) },
    {
      label: "LQC · Pass / Rejected",
      value: `${formatNumber(lqc?.pass)} / ${formatNumber(lqc?.rej)}`,
      highlight: true,
    },
    { label: "LQC · Pass rate", value: passRate(lqc) },
  ];

  const handleExportExcel = () => {
    if (!hasRows) {
      showToast("No data to export", "error");
      return;
    }
    gridRef.current?.api.exportDataAsExcel({
      sheetName: "OQC & LQC Hourly Report",
      fileName: `OQC_LQC_Hourly_Report_${fileSuffix}.xlsx`,
    });
  };

  return (
    <ReportShell
      title="OQC & LQC Hourly Report"
      description="Hourly pass and rejection counts for OQC and LQC."
      reportName="OQC & LQC report"
      date={date}
      onDateChange={setRange}
      onGenerate={generate}
      loading={qcHourlyReportLoading}
      meta={meta}
      error={error}
      hasReport={!!qcHourlyReport}
      onExport={handleExportExcel}
      canExport={hasRows}
      summary={summaryItems}
    >
      <QcHourlyTable gridRef={gridRef} />
    </ReportShell>
  );
};

export default QcHourlyReport;
