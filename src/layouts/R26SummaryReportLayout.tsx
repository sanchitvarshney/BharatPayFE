import React from "react";
import { Clock3, PackageCheck, ScanLine, Speaker, Wrench, CreditCard, ClipboardCheck, Sparkles, Truck } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { setMode } from "@/features/report/report/reportSummarySlice";
import AwbscanReport from "@/pages/report/r26reports/AwbscanReport";
import QCMINQutwardReport from "@/pages/report/r26reports/QCMINQutwardReport";
import TrcHourlyReport from "@/pages/report/r26reports/TrcHourlyReport";
import SoundboxHourlyReport from "@/pages/report/r26reports/SoundboxHourlyReport";
import SwipeHourlyReport from "@/pages/report/r26reports/SwipeHourlyReport";
import PreQcReport from "@/pages/report/r26reports/PreQcReport";
import QcHourlyReport from "@/pages/report/r26reports/QcHourlyReport";
import CleaningSummaryReport from "@/pages/report/r26reports/CleaningSummaryReport";
import DispatchSummaryReport from "@/pages/report/r26reports/DispatchSummaryReport";

type ViewMode = "trc" | "awb" | "qc" | "soundbox" | "swipe" | "preQc" | "cleaning" | "dispatch" | "oqc";

const REPORTS: { value: ViewMode; label: string; icon: React.ElementType; render: () => React.ReactNode }[] = [
  { value: "awb", label: "AWB Scan", icon: ScanLine, render: () => <AwbscanReport /> },
  { value: "qc", label: "QC MIN Outward", icon: PackageCheck, render: () => <QCMINQutwardReport /> },
  { value: "trc", label: "TRC", icon: Wrench, render: () => <TrcHourlyReport /> },
  { value: "soundbox", label: "Soundbox Hourly", icon: Speaker, render: () => <SoundboxHourlyReport /> },
  { value: "swipe", label: "Swipe Hourly", icon: CreditCard, render: () => <SwipeHourlyReport /> },
  { value: "preQc", label: "Pre-QC", icon: ClipboardCheck, render: () => <PreQcReport /> },
  { value: "oqc", label: "OQC / LQC", icon: ClipboardCheck, render: () => <QcHourlyReport /> },
  { value: "cleaning", label: "Cleaning Summary", icon: Sparkles, render: () => <CleaningSummaryReport /> },
  { value: "dispatch", label: "Dispatch Summary", icon: Truck, render: () => <DispatchSummaryReport /> },
];

const R26SummaryReportLayout = () => {
  const mode = useAppSelector((state) => state.reportSummary?.mode) as ViewMode;
  const dispatch = useAppDispatch();

  return (
    <Tabs
      value={mode}
      onValueChange={(value) => dispatch(setMode(value as ViewMode))}
      className="flex h-[calc(100vh-100px)] flex-col bg-slate-50"
    >
      <div className="shrink-0 border-b border-slate-200 bg-white">
        <div className="flex h-[64px] items-center justify-between gap-[12px] border-b border-slate-100 bg-neutral-50 px-[20px]">
          <div className="flex min-w-0 items-center gap-[12px]">
            <div className="flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-md bg-cyan-100 text-[13px] font-bold text-cyan-700">
              R26
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-[16px] font-semibold leading-tight text-slate-700">Summary Report</h1>
              <p className="truncate text-[12px] text-slate-500">Operations summaries across scanning, QC, production and dispatch</p>
            </div>
          </div>
          <span className="hidden items-center gap-1.5 rounded-full border border-slate-200 bg-white px-[10px] py-[4px] text-[12px] text-slate-500 md:flex">
            <Clock3 aria-hidden className="h-3.5 w-3.5" />
            Each report keeps its own date range
          </span>
        </div>
        <div className="overflow-x-auto px-[12px]">
          <TabsList
            aria-label="Summary reports"
            className="h-auto justify-start gap-[2px] rounded-none bg-transparent p-0"
          >
            {REPORTS.map(({ value, label, icon: Icon }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="relative gap-2 whitespace-nowrap rounded-none border-b-2 border-transparent px-[12px] py-[12px] text-[13px] font-medium text-slate-500 shadow-none transition-colors hover:bg-slate-50 hover:text-slate-800 data-[state=active]:border-cyan-600 data-[state=active]:bg-cyan-50/60 data-[state=active]:font-semibold data-[state=active]:text-cyan-800 data-[state=active]:shadow-none"
              >
                <Icon aria-hidden className="h-4 w-4" />
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto lg:overflow-hidden">
        {REPORTS.map(({ value, render }) => (
          <TabsContent
            key={value}
            value={value}
            className="mt-0 p-3 focus-visible:ring-0 focus-visible:ring-offset-0 lg:h-full"
          >
            {render()}
          </TabsContent>
        ))}
      </div>
    </Tabs>
  );
};

export default R26SummaryReportLayout;
