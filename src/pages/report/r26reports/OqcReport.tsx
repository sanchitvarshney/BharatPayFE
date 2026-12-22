import React, { useRef } from "react";
import { AgGridReact } from "@ag-grid-community/react";
import { useAppSelector } from "@/hooks/useReduxHook";
import { showToast } from "@/utils/toasterContext";
import { getOqcReport } from "@/features/report/report/reportSummarySlice";
import OqcTable from "@/table/report/r26tabls/OqcTable";
import ReportShell, { SummaryItem } from "@/components/report/r26/ReportShell";
import { useR26Report } from "@/components/report/r26/useR26Report";
import { formatNumber } from "@/components/report/r26/reportUtils";

const OqcReport: React.FC = () => {
  const { oqcReportLoading, oqcReport } = useAppSelector(
    (state) => state.reportSummary,
  );
  const gridRef = useRef<AgGridReact<any>>(null);
  const { date, setRange, generate, meta, error, fileSuffix } = useR26Report(
    "oqc",
    getOqcReport,
  );

  const summary = oqcReport?.summary;
  const hasRows = !!oqcReport?.hourly_report?.length;
  const passRate =
    summary?.total > 0
      ? `${((Number(summary.pass) / Number(summary.total)) * 100).toFixed(1)}%`
      : "—";

  const summaryItems: SummaryItem[] = [
    { label: "Total Checked", value: formatNumber(summary?.total), highlight: true },
    { label: "Pass", value: formatNumber(summary?.pass) },
    { label: "Rejected", value: formatNumber(summary?.rej) },
    { label: "Pass Rate", value: passRate },
  ];

  const handleExportExcel = () => {
    if (!hasRows) {
      showToast("No data to export", "error");
      return;
    }
    gridRef.current?.api.exportDataAsExcel({
      sheetName: "OQC Hourly Report",
      fileName: `OQC_Hourly_Report_${fileSuffix}.xlsx`,
    });
  };

  return (
    <ReportShell
      title="OQC Hourly Report"
      description="Hourly OQC pass and rejection counts."
      reportName="OQC report"
      date={date}
      onDateChange={setRange}
      onGenerate={generate}
      loading={oqcReportLoading}
      meta={meta}
      error={error}
      hasReport={!!oqcReport}
      onExport={handleExportExcel}
      canExport={hasRows}
      summary={summaryItems}
    >
      <OqcTable gridRef={gridRef} />
    </ReportShell>
  );
};

export default OqcReport;
