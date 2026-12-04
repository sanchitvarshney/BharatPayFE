import React, { useMemo, useState } from "react";
import { ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { useAppSelector } from "@/hooks/useReduxHook";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import { leftAlignedColumn } from "@/utils/agGridAlignUtils";
import { InputAdornment, TextField } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";

const columnDefs: ColDef[] = [
  {
    headerName: "#",
    valueGetter: "node.rowIndex + 1",
    sortable: false,
    filter: false,
    width: 70,
    maxWidth: 70,
  },
  {
    headerName: "Subcategory Name",
    field: "name",
    sortable: true,
    filter: true,
    flex: 1,
    tooltipField: "name",
  },
];

const MasterSubCategoryListTable: React.FC = () => {
  const { getSubCategoryLoading, subCategoryList } = useAppSelector((state) => state.category);
  const [search, setSearch] = useState("");

  const defaultColDef = useMemo<ColDef>(() => ({ filter: true, ...leftAlignedColumn }), []);

  return (
    <div className="h-full flex flex-col">
      <div className="shrink-0 px-[16px] py-[10px] border-b border-neutral-200">
        <TextField
          size="small"
          fullWidth
          placeholder="Search subcategories..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" />
              </InputAdornment>
            ),
          }}
        />
      </div>
      <div className="ag-theme-quartz flex-1 min-h-0">
        <AgGridReact
          loadingOverlayComponent={CustomLoadingOverlay}
          suppressCellFocus={true}
          overlayNoRowsTemplate={OverlayNoRowsTemplate}
          rowData={subCategoryList || []}
          loading={getSubCategoryLoading}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          quickFilterText={search}
          tooltipShowDelay={300}
          enableCellTextSelection={true}
        />
      </div>
    </div>
  );
};

export default MasterSubCategoryListTable;
