import React, { useMemo, useState } from "react";
import { ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getUOMAsync } from "@/features/master/UOM/UOMSlice";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import { leftAlignedColumn } from "@/utils/agGridAlignUtils";
import { IconButton, InputAdornment, TextField, Tooltip, Typography } from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";

const columnDefs: ColDef[] = [
  {
    headerName: "#",
    valueGetter: "node.rowIndex + 1",
    sortable: false,
    filter: false,
    width: 80,
    maxWidth: 80,
  },
  {
    headerName: "Unit",
    field: "units_name",
    sortable: true,
    filter: true,
    flex: 1,
    minWidth: 140,
    cellClass: "font-[500]",
  },
  {
    headerName: "Specification",
    field: "units_details",
    sortable: true,
    filter: true,
    flex: 3,
    minWidth: 240,
    tooltipField: "units_details",
  },
];

const MasterUomTable: React.FC = () => {
  const dispatch = useAppDispatch();
  const { UOM, getUOMloading } = useAppSelector((state) => state.uom);
  const [search, setSearch] = useState("");

  const defaultColDef = useMemo<ColDef>(
    () => ({
      filter: true,
      floatingFilter: false,
      ...leftAlignedColumn,
    }),
    []
  );

  return (
    <div className="h-full flex flex-col">
      <div className="h-[64px] shrink-0 flex items-center justify-between gap-[12px] px-[16px] border-b border-neutral-200 bg-neutral-50">
        <div className="flex items-baseline gap-[8px]">
          <Typography fontSize={16} fontWeight={600} className="text-slate-700">
            Units of Measurement
          </Typography>
          <Typography fontSize={12} className="text-slate-500">
            {UOM?.length ?? 0} records
          </Typography>
        </div>
        <div className="flex items-center gap-[8px]">
          <TextField
            size="small"
            placeholder="Search units..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ width: 260, background: "white" }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
          <Tooltip title="Refresh">
            <span>
              <IconButton onClick={() => dispatch(getUOMAsync())} disabled={getUOMloading}>
                <RefreshIcon />
              </IconButton>
            </span>
          </Tooltip>
        </div>
      </div>

      <div className="ag-theme-quartz flex-1 min-h-0">
        <AgGridReact
          loadingOverlayComponent={CustomLoadingOverlay}
          suppressCellFocus={true}
          overlayNoRowsTemplate={OverlayNoRowsTemplate}
          rowData={UOM}
          loading={getUOMloading}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          quickFilterText={search}
          tooltipShowDelay={300}
          enableCellTextSelection={true}
          pagination={true}
          paginationPageSize={50}
        />
      </div>
    </div>
  );
};

export default MasterUomTable;
