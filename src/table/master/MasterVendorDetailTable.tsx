import React, { useMemo } from "react";
import { ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import { Link } from "react-router-dom";
import { Icons } from "@/components/icons";
import { useAppSelector } from "@/hooks/useReduxHook";
import { leftAlignedColumn } from "@/utils/agGridAlignUtils";

type Props = {
  gridRef?: React.RefObject<AgGridReact<any>>;
  searchText?: string;
  className?: string;
  updateProduct?: boolean;
  setUpdateProduct?: React.Dispatch<React.SetStateAction<boolean>>;
  viewProduct?: boolean;
  setViewProduct?: React.Dispatch<React.SetStateAction<boolean>>;
};

const MasterVendorDetailTable: React.FC<Props> = ({ gridRef, searchText, className = "h-[calc(100vh-150px)]" }) => {
  const { vendor, getvendorLoading } = useAppSelector((state) => state.vendor);
  const columnDefs = useMemo<ColDef[]>(() => [
    { headerName: "#", sortable: false, filter: false, valueGetter: "node.rowIndex+1", width: 70, maxWidth: 70 },
    {
      headerName: "Name",
      field: "vendor_name",
      sortable: true,
      filter: true,
      flex: 1,
      minWidth: 240,
      tooltipField: "vendor_name",
      cellRenderer: (params: any) => (
        <Link to={`/master-vendor/${params.data?.vendor_code}`} className="text-cyan-700 font-[500] hover:underline inline-flex items-center">
          {params.value}
          <Icons.followLink sx={{ fontSize: "15px", ml: 0.75 }} />
        </Link>
      ),
    },
    { headerName: "Code", field: "vendor_code", sortable: true, filter: true, flex: 1, minWidth: 120 },
    {
      headerName: "Status",
      field: "vendor_status",
      sortable: true,
      filter: false,
      width: 120,
      minWidth: 120,
      getQuickFilterText: (p) => (p.value === "A" ? "active" : "inactive"),
      cellRenderer: (params: any) => {
        const active = params.value === "A";
        return (
          <span className={`inline-flex items-center rounded-full px-[10px] py-[1px] text-[12px] font-[500] border ${active ? "bg-green-50 text-green-700 border-green-200" : "bg-red-50 text-red-600 border-red-200"}`}>
            {active ? "Active" : "Inactive"}
          </span>
        );
      },
    },
    { headerName: "PAN No.", field: "vendor_pan", sortable: true, filter: true, flex: 1, minWidth: 130 },
    { headerName: "GST No.", field: "vendor_gst", sortable: true, filter: true, flex: 1, minWidth: 170 },
  ], []);
  const defaultColDef = useMemo<ColDef>(() => {
    return {
      filter: true,
      floatingFilter: false,
      ...leftAlignedColumn,
    };
  }, []);
  return (
    <div className={className}>
      <div className="ag-theme-quartz h-full">
        <AgGridReact
          ref={gridRef}
          quickFilterText={searchText}
          tooltipShowDelay={300}
          enableCellTextSelection={true}
          loading={getvendorLoading}
          loadingOverlayComponent={CustomLoadingOverlay}
          overlayNoRowsTemplate={OverlayNoRowsTemplate}
          suppressCellFocus={true}
          rowData={vendor ? vendor : []}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          pagination={true}
          paginationPageSize={50}
          paginationPageSizeSelector={[20, 50, 100]}
        />
      </div>
    </div>
  );
};

export default MasterVendorDetailTable;
