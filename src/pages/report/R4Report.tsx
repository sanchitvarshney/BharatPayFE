import React, { useCallback, useRef, useState } from "react";
import { DatePicker } from "antd";
import customParseFormat from "dayjs/plugin/customParseFormat";
import dayjs, { Dayjs } from "dayjs";
import { AgGridReact } from "@ag-grid-community/react";
import R4ReportTable from "@/table/report/R4ReportTable";
import SelectSku, { DeviceType } from "@/components/reusable/SelectSku";
import { FormControl, MenuItem, Select } from "@mui/material";
import LoadingButton from "@mui/lab/LoadingButton";
import { showToast } from "@/utils/toasterContext";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getr4Report } from "@/features/report/report/reportSlice";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import Slide from "@mui/material/Slide";
import { TransitionProps } from "@mui/material/transitions";
import List from "@mui/material/List";
import ListItem from "@mui/material/ListItem";
import ListItemText from "@mui/material/ListItemText";
import ListItemAvatar from "@mui/material/ListItemAvatar";
import Avatar from "@mui/material/Avatar";
import DateRangeIcon from "@mui/icons-material/DateRange";
import ShareLocationIcon from "@mui/icons-material/ShareLocation";
import LocationCityIcon from "@mui/icons-material/LocationCity";
import PersonIcon from "@mui/icons-material/Person";
import R4ReportDetailTable from "@/table/report/R4ReportDetailTable";
import { Skeleton } from "@/components/ui/skeleton";
import { rangePresets } from "@/utils/rangePresets";
import { Icons } from "@/components/icons";
import MuiTooltip from "@/components/reusable/MuiTooltip";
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
dayjs.extend(customParseFormat);
const { RangePicker } = DatePicker;

const R4Report: React.FC = () => {
  const dispatch = useAppDispatch();
  const { r4reportLoading, r4ReportDetail, r4ReportDetailLoading, r4report } =
    useAppSelector((state) => state.report);
  const [filter, setFilter] = useState<string>("DEVICE");
  const [device, setDevice] = useState<DeviceType | null>(null);
  const [deviceType, setDeviceType] = useState<string>("");
  const { emitDownloadR4Report, isConnected } = useSocketContext();
  const [date, setDate] = useState<{ from: Dayjs | null; to: Dayjs | null }>({
    from: null,
    to: null,
  });
  const [open, setOpen] = React.useState(false);
  const [pageSize, setPageSize] = useState<number>(20);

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
  const downloadr4report = () => {
    if (filter === "DEVICE") {
      if (!device || !deviceType)
        return showToast("Please select a device and device type", "error");
      emitDownloadR4Report({
        type: "DEVICE",
        deviceId: device?.id,
        deviceType: deviceType === "soundbox" ? "soundBox" : "swipeMachine",
      });
    } else {
      if (!date.from || !date.to)
        return showToast("Please select a date", "error");
      emitDownloadR4Report({
        type: "DATE",
        fromDate: date.from?.format("DD-MM-YYYY"),
        toDate: date.to?.format("DD-MM-YYYY"),
        deviceType: deviceType === "soundbox" ? "soundBox" : "swipeMachine",
      });
    }
  };
  const onBtExport = useCallback(() => {
    gridRef.current!.api.exportDataAsExcel({
      sheetName: "R4 Report", // Set your desired sheet name here
    });
  }, []);

  const handlePageChange = (page: number) => {
    if(filter === "DATE"){
    dispatch(
      getr4Report({
        type: "DATE",
        from: dayjs(date.from).format("DD-MM-YYYY"),
        to: dayjs(date.to).format("DD-MM-YYYY"),
        deviceType,
        limit: pageSize,
        page: page,
      })
    );
  }
  else{
    dispatch(
      getr4Report({
        type: "DEVICE",
        deviceType,
        device: device?.id,
        limit: pageSize,
        page: page,
      })
    );
  }
  };

  const handlePageSizeChange = (pageSize: number) => {
    setPageSize(pageSize);
    if(filter === "DATE"){
    dispatch(
      getr4Report({
        type: "DATE",
        from: dayjs(date.from).format("DD-MM-YYYY"),
        to: dayjs(date.to).format("DD-MM-YYYY"),
        page: 1,
        limit: pageSize,
      })
    );
  }
  else{
    dispatch(
      getr4Report({
        type: "DEVICE",
        deviceType,
        device: device?.id,
        page: 1,
        limit: pageSize,
      })
    );
  }
  };
  const handleSearch = () => {
    if (filter === "DEVICE") {
      if (!device || !deviceType) {
        showToast("Please select a device and device type", "error");
      } else {
        dispatch(
          getr4Report({
            type: "DEVICE",
            device: device?.id,
            deviceType,
            limit: pageSize,
            page: 1,
          })
        );
      }
    }
    if (filter === "DATE") {
      if (!date.from || !date.to) {
        showToast("Please select a date", "error");
      } else {
        dispatch(
          getr4Report({
            type: "DATE",
            from: dayjs(date.from).format("DD-MM-YYYY"),
            to: dayjs(date.to).format("DD-MM-YYYY"),
            deviceType,
            limit: pageSize,
            page: 1,
          })
        );
      }
    }
  };

  return (
    <>
      <Dialog
        fullScreen
        open={open}
        onClose={handleClose}
        TransitionComponent={Transition}
      >
        <div className="border-b h-[50px] border-neutral-300 bg-neutral-200 flex items-center px-[20px]">
          <IconButton
            size="small"
            edge="start"
            onClick={handleClose}
            aria-label="close"
          >
            <CloseIcon fontSize="small" />
          </IconButton>
          <Typography
            sx={{ ml: 2, flex: 1 }}
            variant="h6"
            component="div"
            fontWeight={500}
            fontSize={18}
          >
            {r4ReportDetail &&
              `#${
                r4ReportDetail?.productionData?.productImei !== "--"
                  ? r4ReportDetail?.productionData?.productImei
                  : r4ReportDetail?.productionData?.productSrlNo
              }`}

            {r4ReportDetailLoading && (
              <Skeleton className="h-[30px] w-[300px]" />
            )}
          </Typography>
        </div>
        <div className="h-full grid grid-cols-[400px_1fr] w-full ">
          <div className="h-full border-r border-neutral-300">
            <List
              sx={{ width: "100%", maxWidth: 360, bgcolor: "background.paper" }}
            >
              <ListItem>
                <ListItemAvatar>
                  <Avatar>
                    <LocationCityIcon />
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary="Pick Location"
                  secondary={
                    <>
                      {r4ReportDetailLoading ? (
                        <Skeleton className="h-[15px] w-[100px]" />
                      ) : (
                        r4ReportDetail?.productionData?.productionLocation
                      )}
                    </>
                  }
                />
              </ListItem>
              <ListItem>
                <ListItemAvatar>
                  <Avatar>
                    <ShareLocationIcon />
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary="Drop Location"
                  secondary={
                    <>
                      {r4ReportDetailLoading ? (
                        <Skeleton className="h-[15px] w-[130px]" />
                      ) : (
                        r4ReportDetail?.productionData?.dropLocation
                      )}
                    </>
                  }
                />
              </ListItem>
              <ListItem>
                <ListItemAvatar>
                  <Avatar>
                    <DateRangeIcon />
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary="Insert Date"
                  secondary={
                    <>
                      {r4ReportDetailLoading ? (
                        <Skeleton className="h-[15px] w-[150px]" />
                      ) : (
                        r4ReportDetail?.productionData?.insertDate
                      )}
                    </>
                  }
                />
              </ListItem>

              <ListItem>
                <ListItemAvatar>
                  <Avatar>
                    <PersonIcon />
                  </Avatar>
                </ListItemAvatar>
                <ListItemText
                  primary="Insert By"
                  secondary={
                    <>
                      {r4ReportDetailLoading ? (
                        <Skeleton className="h-[15px] w-[100px]" />
                      ) : (
                        r4ReportDetail?.productionData?.insertBy
                      )}
                    </>
                  }
                />
              </ListItem>
            </List>
          </div>
          <div className="h-full ">
            <R4ReportDetailTable />
          </div>
        </div>
      </Dialog>
      <div className="bg-white h-[calc(100vh-100px)] flex overflow-hidden">
        <ReportSidePanel
          code="R4"
          title="Production Report"
          subtitle="Filter by SKU or date range"
          railActions={[
            { label: "Search", icon: <Icons.search fontSize="small" />, onClick: handleSearch, loading: r4reportLoading },
            { label: "Download", icon: <Icons.download fontSize="small" />, onClick: downloadr4report, disabled: !isConnected },
            { label: "Export current page", icon: <Icons.download fontSize="small" />, onClick: onBtExport, disabled: !r4report },
          ]}
          footer={
            <>
              <div className="flex items-center gap-[6px]">
                <MuiTooltip title={isConnected ? "Download full report as Excel" : "Download unavailable: not connected"} placement="top">
                  <span>
                    <LoadingButton
                      variant="outlined"
                      disabled={!isConnected}
                      onClick={downloadr4report}
                      startIcon={<Icons.download fontSize="small" />}
                    >
                      Download
                    </LoadingButton>
                  </span>
                </MuiTooltip>
                <MuiTooltip title="Export current page to Excel" placement="top">
                  <span>
                    <IconButton size="small" color="primary" disabled={!r4report} onClick={onBtExport} aria-label="Export current page">
                      <Icons.download fontSize="small" />
                    </IconButton>
                  </span>
                </MuiTooltip>
              </div>
              <LoadingButton
                loading={r4reportLoading}
                variant="contained"
                disableElevation
                startIcon={<Icons.search fontSize="small" />}
                loadingPosition="start"
                onClick={handleSearch}
              >
                Search
              </LoadingButton>
            </>
          }
        >
          <ReportField label="Filter By" required>
            <FormControl fullWidth size="small">
              <Select value={filter} onChange={(e) => setFilter(e.target.value)} sx={{ height: 40 }}>
                <MenuItem value={"DEVICE"}>SKU</MenuItem>
                <MenuItem value={"DATE"}>Date</MenuItem>
              </Select>
            </FormControl>
          </ReportField>
          <ReportField label="Device Type" required>
            <FormControl fullWidth size="small">
              <Select value={deviceType} onChange={(e) => setDeviceType(e.target.value)} displayEmpty sx={{ height: 40 }}>
                <MenuItem value="" disabled>
                  <em className="text-slate-400">Select device type</em>
                </MenuItem>
                <MenuItem value="soundbox">Sound Box</MenuItem>
                <MenuItem value="swipemachine">Swipe Machine</MenuItem>
                <MenuItem value="scrapDevice">Scrap Device</MenuItem>
              </Select>
            </FormControl>
          </ReportField>
          {filter === "DEVICE" && (
            <ReportField label="SKU" required>
              <SelectSku varient="outlined" size="small" onChange={(e) => setDevice(e)} value={device} />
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
                format="DD/MM/YYYY"
              />
            </ReportField>
          )}
        </ReportSidePanel>

        <div className="flex-1 min-w-0">
          <R4ReportTable
            setOpen={setOpen}
            gridRef={gridRef}
            deviceType={deviceType === "soundbox" ? "soundBox" : "swipeMachine"}
            handlePageChange={handlePageChange}
            handlePageSizeChange={handlePageSizeChange}
            pageSize={pageSize}
          />
        </div>
      </div>
    </>
  );
};

export default R4Report;
