import React, { useMemo } from "react";
import { ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import { useAppSelector } from "@/hooks/useReduxHook";
import { Link } from "react-router-dom";
import { Icons } from "@/components/icons";
import { leftAlignedColumn } from "@/utils/agGridAlignUtils";

type Props = {
  gridRef?: React.RefObject<AgGridReact<any>>;
  searchText?: string;
  className?: string;
};

const MasterClientDetailTable: React.FC<Props> = ({ gridRef, searchText, className = "h-[calc(100vh-150px)]" }) => {
  const { clientdata, getClientLoading } = useAppSelector((state) => state.client);

  const columnDefs = useMemo<ColDef[]>(
    () => [
      { headerName: "#", sortable: false, filter: false, valueGetter: "node.rowIndex + 1", width: 70, maxWidth: 70 },
      { headerName: "Client ID", field: "c_id", sortable: true, filter: true, width: 140, minWidth: 120 },
      {
        headerName: "Client Name",
        field: "name",
        sortable: true,
        filter: true,
        flex: 2,
        minWidth: 240,
        tooltipField: "name",
        cellRenderer: (params: any) => (
          <Link to={`/master-client/${params.data?.c_id}`} className="text-cyan-700 font-[500] hover:underline inline-flex items-center">
            {params.value}
            <Icons.followLink sx={{ fontSize: "15px", ml: 0.75 }} />
          </Link>
        ),
      },
      { headerName: "GST Number", field: "gst", sortable: true, filter: true, flex: 1, minWidth: 170 },
      { headerName: "Mobile", field: "mobile", sortable: true, filter: true, flex: 1, minWidth: 130 },
      { headerName: "Email", field: "email", sortable: true, filter: true, flex: 1, minWidth: 200, tooltipField: "email" },
      { headerName: "City", field: "city", sortable: true, filter: true, flex: 1, minWidth: 120 },
    ],
    []
  );

  const defaultColDef = useMemo<ColDef>(() => ({ filter: true, ...leftAlignedColumn }), []);

  return (
    <div className={className}>
      <div className="ag-theme-quartz h-full">
        <AgGridReact
          ref={gridRef}
          loading={getClientLoading}
          loadingOverlayComponent={CustomLoadingOverlay}
          overlayNoRowsTemplate={OverlayNoRowsTemplate}
          suppressCellFocus={true}
          rowData={clientdata || []}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          quickFilterText={searchText}
          tooltipShowDelay={300}
          enableCellTextSelection={true}
          pagination={true}
          paginationPageSize={50}
          paginationPageSizeSelector={[20, 50, 100]}
        />
      </div>
    </div>
  );
};

export default MasterClientDetailTable;
