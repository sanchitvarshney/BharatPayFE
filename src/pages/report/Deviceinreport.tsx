import React, { useCallback, useRef, useState } from "react";
import { DatePicker } from "antd";
import dayjs, { Dayjs } from "dayjs";
import customParseFormat from "dayjs/plugin/customParseFormat";
import DeviceMinReportTable from "@/table/report/DeviceMinReportTable";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import {
  clearR1data,
  getMainR1Data,
} from "@/features/report/report/reportSlice";
import { AgGridReact } from "@ag-grid-community/react";
import { CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { replaceBrWithNewLine } from "@/utils/replacebrtag";
import LoadingButton from "@mui/lab/LoadingButton";
import SearchIcon from "@mui/icons-material/Search";
import {
  Dialog,
  Divider,
  FormControl,
  IconButton,
  List,
  ListItem,
  ListItemText,
  MenuItem,
  Paper,
  Select,
  Slide,
  TextField,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import R1reportTable from "@/table/report/R1reportTable";
import { showToast } from "@/utils/toasterContext";
import { TransitionProps } from "@mui/material/transitions";
import { Icons } from "@/components/icons";
import MuiTooltip from "@/components/reusable/MuiTooltip";
import { rangePresets } from "@/utils/rangePresets";
import { useSocketContext } from "@/components/context/SocketContext";
import ReportSidePanel, { ReportField } from "@/components/report/ReportSidePanel";
const Transition = React.forwardRef(function Transition(
  props: TransitionProps & {
    children: React.ReactElement<unknown>;
  },
  ref: React.Ref<unknown>
) {
  return <Slide direction="up" ref={ref} {...props} />;
});
const Deviceinreport: React.FC = () => {
  const [type, setType] = useState<string>("min");
  const [detail, setDetail] = useState<boolean>(false);
  const [min, setMin] = useState<string>("");
  const [date, setDate] = useState<{ from: Dayjs | null; to: Dayjs | null }>({
    from: null,
    to: null,
  });
  const [pageSize, setPageSize] = useState<number>(20);
  const [page, setPage] = useState<number>(1);

  const dispatch = useAppDispatch();
  dayjs.extend(customParseFormat);
  const { r1Data, mainR1ReportLoading, mainR1Report } = useAppSelector(
    (state) => state.report
  );
  const { emitDownloadR1Report,isConnected } = useSocketContext();
  const gridRef = useRef<AgGridReact<any>>(null);
  const { RangePicker } = DatePicker;

  const onBtExport = useCallback(() => {
    mainR1Report &&
      gridRef.current!.api.exportDataAsExcel({
        sheetName: "R1 Report", // Set your desired sheet name here
      });
  }, [mainR1Report]);

  const handleDownload = () => {
    emitDownloadR1Report({
      from: dayjs(date.from).format("DD-MM-YYYY"),
      to: dayjs(date.to).format("DD-MM-YYYY"),
      type: type,
      columns: [
        "MIN No.",
        "Insert Date",
        "SKU Code",
        "SKU Name",
        "Unit",
        "QTY",
        "In Location",
        "Vendor Name",
        "Vendor Code",
        "Vendor Address",
        "DOC Type",
        "DOC No.",
        "DOC Date",
      ],
    });
  };

  const handlePageChange = (page: number) => {
    setPage(page);
    dispatch(
      getMainR1Data({
        type: "date",
        from: dayjs(date.from).format("DD-MM-YYYY"),
        to: dayjs(date.to).format("DD-MM-YYYY"),
        data: "",
        page: page,
        limit: pageSize,
      })
    );
  };

  const handlePageSizeChange = (size: number) => {
    setPageSize(size);
    dispatch(
      getMainR1Data({
        type: "date",
        from: dayjs(date.from).format("DD-MM-YYYY"),
        to: dayjs(date.to).format("DD-MM-YYYY"),
        data: "",
        page: page,
        limit: size,
      })
    );
  };

  const searchByDate = () => {
    if (!date.from || !date.to) {
      showToast("Please select date range", "error");
      return;
    }
    dispatch(
      getMainR1Data({
        type: "date",
        from: dayjs(date.from).format("DD-MM-YYYY"),
        to: dayjs(date.to).format("DD-MM-YYYY"),
        data: "",
        page: 1,
        limit: pageSize,
      })
    );
  };

  const searchByMin = () => {
    if (!min) {
      showToast("Please enter MIN", "error");
      return;
    }
    dispatch(
      getMainR1Data({
        type: "min",
        data: min,
        from: "",
        to: "",
        page: 1,
        limit: pageSize,
      })
    );
  };

  return (
    <>
      <Dialog
        fullScreen
        open={detail}
        TransitionComponent={Transition}
        onClose={() => setDetail(false)}
      >
        <div className="h-[50px] bg-neutral-200 flex items-center justify-between px-[10px]">
          <Typography variant="h3" fontSize={18} fontWeight={500}>
            <Typography fontWeight={500} fontSize={16}>
              #{min}
            </Typography>
          </Typography>
          <IconButton
            onClick={() => {
              setDetail(false);
              setMin("");
              dispatch(clearR1data());
            }}
          >
            <CloseIcon fontSize="medium" />
          </IconButton>
        </div>
        <Divider />
        <div className="h-full grid grid-cols-[400px_1fr] bg-white">
          <div className="h-full border-r border-neutral-300">
            <Paper elevation={2} className="h-full rounded-md">
              <CardHeader className="p-0 h-[40px] flex justify-center px-[10px] bg-hbg border-b">
                <CardTitle className="font-[500] text-slate-600">
                  Report Detail
                </CardTitle>
              </CardHeader>
              <CardContent className="p-[10px] h-[calc(100vh-90px)] overflow-y-auto">
                <List>
                  <ListItem>
                    <ListItemText
                      primary="SKU Code"
                      secondary={r1Data ? r1Data?.head?.skuCode : "--"}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText
                      primary="SKU Name"
                      secondary={
                        r1Data
                          ? r1Data?.head?.skuName + r1Data?.head?.uom
                          : "--"
                      }
                    />
                  </ListItem>
                  <Divider />
                  <ListItem>
                    <ListItemText
                      primary="IN Location"
                      secondary={r1Data ? r1Data?.head?.inLoc : "--"}
                    />
                  </ListItem>

                  <ListItem>
                    <ListItemText
                      primary="Vendor Code"
                      secondary={r1Data ? r1Data?.head?.vendorCode : "--"}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText
                      primary="Vendor Name"
                      secondary={r1Data ? r1Data?.head?.vendorName : "--"}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText
                      primary="Vendor Address"
                      secondary={
                        r1Data
                          ? replaceBrWithNewLine(r1Data?.head?.vendorAddress)
                          : "--"
                      }
                    />
                  </ListItem>
                  <Divider />

                  <ListItem>
                    <ListItemText
                      primary="Doc Type"
                      secondary={r1Data ? r1Data?.head?.docType : "--"}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText
                      primary="Doc No."
                      secondary={r1Data ? r1Data?.head?.docNo : "--"}
                    />
                  </ListItem>
                  <ListItem>
                    <ListItemText
                      primary="Doc Date."
                      secondary={r1Data ? r1Data?.head?.docDate : "--"}
                    />
                  </ListItem>
                </List>
              </CardContent>
            </Paper>
          </div>
          <div>
            <div className="h-[calc(100vh-135px)] ">
              <DeviceMinReportTable gridRef={gridRef} />
            </div>
          </div>
        </div>
      </Dialog>
      <div className="bg-white h-[calc(100vh-100px)] flex overflow-hidden">
        <ReportSidePanel
          code="R1"
          title="Device MIN Report"
          subtitle="Search by MIN number or date range"
          railActions={
            type === "date"
              ? [
                  { label: "Search", icon: <SearchIcon fontSize="small" />, onClick: searchByDate, disabled: !date.from || !date.to, loading: mainR1ReportLoading },
                  { label: "Download", icon: <Icons.download fontSize="small" />, onClick: handleDownload, disabled: !isConnected || !mainR1Report },
                ]
              : [
                  { label: "Search", icon: <SearchIcon fontSize="small" />, onClick: searchByMin, disabled: !min, loading: mainR1ReportLoading },
                  { label: "Export to Excel", icon: <Icons.download fontSize="small" />, onClick: () => onBtExport(), disabled: !mainR1Report },
                ]
          }
          footer={
            <>
                {type === "date" ? (
                  <>
                    <MuiTooltip title={isConnected ? "Download full report as Excel" : "Download unavailable: not connected"} placement="top">
                      <span>
                        <LoadingButton
                          variant="outlined"
                          disabled={!isConnected || !mainR1Report}
                          onClick={handleDownload}
                          startIcon={<Icons.download fontSize="small" />}
                        >
                          Download
                        </LoadingButton>
                      </span>
                    </MuiTooltip>
                    <LoadingButton
                      loadingPosition="start"
                      onClick={searchByDate}
                      variant="contained"
                      disableElevation
                      loading={mainR1ReportLoading}
                      disabled={!date.from || !date.to || mainR1ReportLoading}
                      startIcon={<SearchIcon fontSize="small" />}
                    >
                      Search
                    </LoadingButton>
                  </>
                ) : (
                  <>
                    <MuiTooltip title="Export results to Excel" placement="top">
                      <span>
                        <LoadingButton
                          variant="outlined"
                          disabled={!mainR1Report}
                          onClick={() => onBtExport()}
                          startIcon={<Icons.download fontSize="small" />}
                        >
                          Download
                        </LoadingButton>
                      </span>
                    </MuiTooltip>
                    <LoadingButton
                      loadingPosition="start"
                      variant="contained"
                      disableElevation
                      loading={mainR1ReportLoading}
                      disabled={!min}
                      onClick={searchByMin}
                      startIcon={<SearchIcon fontSize="small" />}
                    >
                      Search
                    </LoadingButton>
                  </>
                )}
            </>
          }
        >
                <ReportField label="Search By" required>
                  <FormControl fullWidth size="small">
                    <Select value={type} onChange={(e) => setType(e.target.value)} sx={{ height: 40 }}>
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
                  </FormControl>
                </ReportField>
                {type === "date" && (
                  <ReportField label="Date Range" required>
                    <RangePicker
                      placement="bottomRight"
                      className="w-full h-[40px]"
                      format="DD-MM-YYYY"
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
                  <ReportField label="MIN No." required>
                    <TextField
                      size="small"
                      fullWidth
                      placeholder="Enter MIN number"
                      value={min}
                      onChange={(e) => setMin(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") searchByMin();
                      }}
                    />
                  </ReportField>
                )}
        </ReportSidePanel>

        <div className="flex-1 min-w-0">
          <R1reportTable
            gridRef={gridRef}
            setMin={setMin}
            setOpen={setDetail}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
            pageSize={pageSize}
          />
        </div>
      </div>
    </>
  );
};

export default Deviceinreport;
