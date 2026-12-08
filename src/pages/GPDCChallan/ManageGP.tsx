import React, { useCallback, useMemo, useState } from "react";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import dayjs, { Dayjs } from "dayjs";
import { ColDef } from "@ag-grid-community/core";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import {
  getListofGPDC,
  printGPDC,
  setDateRange,
} from "@/features/GPDCChallan/GPDCChallanSlice";
import CustomPagination from "@/components/reusable/CustomPagination";
import { AgGridReact } from "@ag-grid-community/react";

import LoadingButton from "@mui/lab/LoadingButton";
import SearchIcon from "@mui/icons-material/Search";
import {
  Button as MuiButton,
  Dialog,
  DialogContent,
  DialogTitle,
  FormControl,
  IconButton,
  Menu,
  MenuItem,
  Select,
  TextField,
  Typography,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";
import ImageOutlinedIcon from "@mui/icons-material/ImageOutlined";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import FileDownloadOutlinedIcon from "@mui/icons-material/FileDownloadOutlined";
import ReceiptLongOutlinedIcon from "@mui/icons-material/ReceiptLongOutlined";
import { showToast } from "@/utils/toasterContext";
import { Icons } from "@/components/icons";
import { rangePresets } from "@/utils/rangePresets";
import { Button } from "@/components/ui/button";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import RangeSelect from "@/components/reusable/antSelecters/RangeSelect";
import { leftAlignedColumn, rightAlignedColumn } from "@/utils/agGridAlignUtils";
import { StatusChipCellRenderer } from "@/components/reusable/StatusChip";
const fileNameFromUrl = (url: string) => {
  try {
    const name = decodeURIComponent(new URL(url).pathname.split("/").pop() || "");
    return name || url;
  } catch {
    return url.split("?")[0].split("/").pop() || url;
  }
};

const fileIcon = (name: string) => {
  const ext = name.split(".").pop()?.toLowerCase() ?? "";
  if (ext === "pdf") return <PictureAsPdfOutlinedIcon className="text-red-600" />;
  if (["jpg", "jpeg", "png", "gif", "webp"].includes(ext)) return <ImageOutlinedIcon className="text-cyan-700" />;
  return <DescriptionOutlinedIcon className="text-slate-500" />;
};

const openInNewTab = (url: string) => window.open(url, "_blank", "noopener,noreferrer");

const ManageGP: React.FC = () => {
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const dispatch = useAppDispatch();
  const { manageGPDCData, printLoading, dateRange, getGPDCLoading } =
    useAppSelector((state) => state.gpdcChallan);
  const [colapse, setcolapse] = useState<boolean>(false);
  const [type, setType] = useState<string>("datewise");
  const [gpdcNo, setGpdcNo] = useState<string>("");
  const [date, setDate] = useState<{ from: Dayjs | null; to: Dayjs | null }>({
    from: null,
    to: null,
  });
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [selectedRow, setSelectedRow] = useState<any>(null);
  const [docsRow, setDocsRow] = useState<any>(null);
  const docs: string[] = Array.isArray(docsRow?.documents) ? docsRow.documents.filter(Boolean) : [];

  const handleMenuClick = (
    event: React.MouseEvent<HTMLElement>,
    rowData: any
  ) => {
    setAnchorEl(event.currentTarget);
    setSelectedRow(rowData);
  };

  const columnDefs: ColDef[] = [
    {
      headerName: "",
      // pinned: "right",
      sortable: false,
      filter: false,
      cellRenderer: (params: { data: any }) => (
        <IconButton
          size="small"
          onClick={(e) => handleMenuClick(e, params.data)}
          className="hover:bg-gray-100"
        >
          <MoreVertIcon fontSize="small" />
        </IconButton>
      ),
      width: 60,
    },
    {
      headerName: "#",
      field: "id",
      sortable: true,
      filter: true,
      width: 100,
      valueGetter: "node.rowIndex+1",
    },
    {
      headerName: "GP DC No.",
      field: "txnNo",
      sortable: true,
      filter: true,
    },
    {
      headerName: "Type",
      field: "moduleType",
      sortable: true,
      filter: true,
      width: 120,
    },
    {
      headerName: "Total Qty",
      field: "totalQty",
      sortable: true,
      filter: "agNumberColumnFilter",
      width: 110,
      ...rightAlignedColumn,
    },
    {
      headerName: "Returned Qty",
      field: "returnedQty",
      sortable: true,
      filter: "agNumberColumnFilter",
      width: 130,
      ...rightAlignedColumn,
    },
    {
      headerName: "Pending Qty",
      field: "pendingQty",
      sortable: true,
      filter: "agNumberColumnFilter",
      width: 125,
      cellClass: (p: any) =>
        Number(p.value) > 0 ? "text-amber-700 font-[600]" : "text-slate-400",
      ...rightAlignedColumn,
    },
    {
      headerName: "Status",
      field: "status",
      sortable: true,
      filter: true,
      width: 130,
      cellRenderer: StatusChipCellRenderer,
    },
    {
      headerName: "Invoice / Challan",
      field: "documents",
      sortable: false,
      filter: false,
      width: 130,
      cellRenderer: (params: { data: any }) => {
        const count = Array.isArray(params.data?.documents) ? params.data.documents.filter(Boolean).length : 0;
        if (!count) return <span className="text-slate-400">—</span>;
        return (
          <MuiButton
            size="small"
            variant="text"
            startIcon={<AttachFileIcon fontSize="small" />}
            sx={{ textTransform: "none", px: 1 }}
            onClick={() => setDocsRow(params.data)}
          >
            View ({count})
          </MuiButton>
        );
      },
    },
    {
      headerName: "Recipient Name",
      field: "name",
      sortable: true,
      filter: true,
    },
    {
      headerName: "Mobile",
      field: "mobile",
      sortable: true,
      filter: true,
    },
    {
      headerName: "Email",
      field: "email",
      sortable: true,
      filter: true,
    },
    {
      headerName: "Created Date",
      field: "insertDt",
      sortable: true,
      filter: true,
    },
    {
      headerName: "Created By",
      field: "user_name",
      sortable: true,
      filter: true,
    },
  ];
  const defaultColDef = useMemo<ColDef>(() => {
    return {
      filter: true,
      ...leftAlignedColumn,
      wrapText: true,
      autoHeight: true,
      wrapHeaderText: true,
      autoHeaderHeight: true,
      suppressHeaderMenuButton: true,
    };
  }, []);

  const handlePageChange = useCallback(
    (page: number) => {
      setCurrentPage(page);
      dispatch(
        getListofGPDC({
          wise: type,
          ...(type === "gpdcwise"
            ? { txn: gpdcNo }
            : { from: dateRange?.from || "", to: dateRange?.to || "" }),
          page: page,
          limit: pageSize,
        })
      );
    },
    [dispatch, pageSize, type, dateRange, gpdcNo]
  );

  const handlePageSizeChange = useCallback(
    (size: number) => {
      setPageSize(size);
      setCurrentPage(1); // Reset to first page when changing page size
      if (dateRange || gpdcNo) {
        dispatch(
          getListofGPDC({
            wise: type,
            ...(type === "gpdcwise"
              ? { txn: gpdcNo }
              : { from: dateRange?.from || "", to: dateRange?.to || "" }),
            page: 1,
            limit: size,
          })
        );
      }
    },
    [dispatch, type, dateRange, gpdcNo]
  );
  const handleDateChange = (dates: {
    from: Dayjs | null;
    to: Dayjs | null;
  }) => {
    setDate(dates);
  };

  const handlePrintChallan = () => {
    if (selectedRow?.txnNo) {
      dispatch(printGPDC({ id: selectedRow.txnNo })).then((res: any) => {
        if (res.payload?.success) {
          showToast("GP DC downloaded successfully", "success");
        }
      });
    }
    setAnchorEl(null);
  };

  return (
    <div className="flex bg-white h-[calc(100vh-100px)] relative">
      <div
        className={`transition-all flex flex-col gap-[10px] h-[calc(100vh-100px)]  border-r border-neutral-300   ${
          colapse ? "min-w-0 max-w-0" : "min-w-[400px] max-w-[400px] "
        }`}
      >
        <div
          className={`transition-all ${
            colapse ? "left-0" : "left-[400px]"
          } w-[16px] p-0  h-full top-0 bottom-0 absolute rounded-none  text-slate-600 z-[10] flex items-center justify-center`}
        >
          <Button
            onClick={() => setcolapse(!colapse)}
            className={`transition-all w-[16px] p-0 py-[35px] bg-neutral-200  rounded-none hover:bg-neutral-300/50 text-slate-600 hover:h-full shadow-sm shadow-neutral-400 duration-300   `}
          >
            {colapse ? (
              <Icons.right fontSize="small" />
            ) : (
              <Icons.left fontSize="small" />
            )}
          </Button>
        </div>
        <div className="overflow-x-hidden overflow-y-auto ">
          <div className="flex items-center gap-[10px] p-[10px]  mt-[20px]">
            <FormControl fullWidth>
              <Select
                value={type}
                defaultValue="datewise"
                onChange={(e) => setType(e.target.value)}
              >
                {[
                  { value: "gpdcwise", label: "GP DC No.", isDisabled: false },
                  { value: "datewise", label: "Date", isDisabled: false },
                ].map((item) => (
                  <MenuItem
                    disabled={item.isDisabled}
                    value={item.value}
                    key={item.value}
                  >
                    {item.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </div>
          <div className=" p-[10px]">
            {type === "gpdcwise" ? (
              <div className="flex flex-col gap-[20px] ">
                <TextField
                  label="GP DC No."
                  value={gpdcNo}
                  onChange={(e) => setGpdcNo(e.target.value)}
                />

                <div className="flex items-center justify-between">
                  <LoadingButton
                    className="max-w-max"
                    variant="contained"
                    loading={getGPDCLoading}
                    onClick={() => {
                      if (gpdcNo) {
                        dispatch(
                          getListofGPDC({
                            wise: "gpdcwise",
                            txn: gpdcNo,
                            limit: pageSize,
                            page: 1,
                          })
                        );
                        setCurrentPage(1);
                      } else {
                        showToast("Please enter GP DC No.", "error");
                      }
                    }}
                    startIcon={<SearchIcon fontSize="small" />}
                  >
                    Search
                  </LoadingButton>
                </div>
              </div>
            ) : type === "datewise" ? (
              <div className="flex flex-col gap-[20px] ">
                <RangeSelect
                  value={date}
                  onChange={handleDateChange}
                  disabledDate={(current) => {
                    return current ? current > dayjs() : false;
                  }}
                  format="DD/MM/YYYY"
                  presets={rangePresets}
                  placeholder={["Start Date", "End Date"]}
                />
                <div className="flex justify-between">
                  <LoadingButton
                    loadingPosition="start"
                    onClick={() => {
                      if (!date.from || !date.to) {
                        showToast("Please select date range", "error");
                      } else {
                        const startDate = dayjs(date.from).format("DD-MM-YYYY");
                        const endDate = dayjs(date.to).format("DD-MM-YYYY");
                        dispatch(
                          setDateRange({ from: startDate, to: endDate } as any)
                        );

                        dispatch(
                          getListofGPDC({
                            wise: "datewise",
                            from: startDate,
                            to: endDate,
                            limit: pageSize,
                            page: 1,
                          })
                        );
                        setCurrentPage(1);
                      }
                    }}
                    variant="contained"
                    loading={getGPDCLoading}
                    //   disabled={!date || mainR1ReportLoading}
                    startIcon={<SearchIcon fontSize="small" />}
                  >
                    Search
                  </LoadingButton>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
      <div className="w-full">
        <div>
          <div className="relative ag-theme-quartz h-[calc(100vh-190px)]">
            <AgGridReact
              loadingOverlayComponent={CustomLoadingOverlay}
              loading={getGPDCLoading || printLoading}
              overlayNoRowsTemplate={OverlayNoRowsTemplate}
              suppressCellFocus={true}
              rowData={
                Array.isArray(manageGPDCData?.data) ? manageGPDCData.data : []
              }
              columnDefs={columnDefs}
              defaultColDef={defaultColDef}
              enableCellTextSelection={true}
            />
          </div>
          <div className="p-4 border-t">
            <CustomPagination
              currentPage={currentPage}
              totalPages={manageGPDCData?.pagination?.total_pages}
              totalRecords={manageGPDCData?.pagination?.total}
              onPageChange={handlePageChange}
              pageSize={pageSize}
              onPageSizeChange={handlePageSizeChange}
            />
          </div>
        </div>
        <Menu
          anchorEl={anchorEl}
          open={Boolean(anchorEl)}
          onClose={() => setAnchorEl(null)}
          anchorOrigin={{
            vertical: "bottom",
            horizontal: "right",
          }}
          transformOrigin={{
            vertical: "top",
            horizontal: "right",
          }}
        >
          <MenuItem onClick={handlePrintChallan} sx={{ minWidth: 180, gap: 1.25, fontSize: 14 }}>
            <FileDownloadOutlinedIcon fontSize="small" sx={{ color: "#0891b2" }} />
            Gate Pass
          </MenuItem>
          <MenuItem
            disabled={!(Array.isArray(selectedRow?.documents) && selectedRow.documents.length > 0)}
            onClick={() => {
              setDocsRow(selectedRow);
              setAnchorEl(null);
            }}
            sx={{ minWidth: 180, gap: 1.25, fontSize: 14 }}
          >
            <ReceiptLongOutlinedIcon fontSize="small" sx={{ color: "#7c3aed" }} />
            View Invoice
          </MenuItem>
        </Menu>

        <Dialog open={Boolean(docsRow)} onClose={() => setDocsRow(null)} maxWidth="sm" fullWidth>
          <DialogTitle sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2, pb: 1 }}>
            <span>
              <Typography fontSize={17} fontWeight={600} className="text-slate-800 leading-tight">
                Documents
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                {docsRow?.txnNo} · {docs.length} file{docs.length === 1 ? "" : "s"}
              </Typography>
            </span>
            <IconButton size="small" onClick={() => setDocsRow(null)} aria-label="Close">
              <CloseIcon fontSize="small" />
            </IconButton>
          </DialogTitle>
          <DialogContent dividers sx={{ p: 0 }}>
            {docs.length ? (
              <ul className="divide-y divide-neutral-100">
                {docs.map((url, i) => {
                  const name = fileNameFromUrl(url);
                  return (
                    <li key={`${i}-${name}`} className="flex items-center gap-[12px] px-[20px] py-[12px] hover:bg-neutral-50">
                      <span className="h-[36px] w-[36px] shrink-0 rounded-md bg-neutral-100 flex items-center justify-center">{fileIcon(name)}</span>
                      <button type="button" onClick={() => openInNewTab(url)} className="flex-1 min-w-0 text-left" title={name}>
                        <span className="block truncate text-[13px] font-[500] text-slate-800 hover:text-cyan-700 hover:underline">{name}</span>
                        <span className="block text-[11px] text-slate-400">Document {i + 1}</span>
                      </button>
                      <MuiButton size="small" variant="outlined" endIcon={<OpenInNewIcon fontSize="small" />} sx={{ textTransform: "none" }} onClick={() => openInNewTab(url)}>
                        Open
                      </MuiButton>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="px-[20px] py-[32px] text-center text-[13px] text-slate-400">No documents attached.</div>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default ManageGP;
