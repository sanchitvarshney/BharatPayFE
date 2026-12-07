import React, { useMemo, useState } from "react";
import { ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import { Button, IconButton, InputAdornment, TextField, Tooltip, Typography } from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import ChevronRightIcon from "@mui/icons-material/ChevronRight";
import { getCategoryList } from "@/features/master/Category/CategorySlice";
import { leftAlignedColumn } from "@/utils/agGridAlignUtils";

type Props = {
  onViewSubcategories: (category: { catId: string; name: string }) => void;
  activeCatId?: string;
};

const MasterCategoryList: React.FC<Props> = ({ onViewSubcategories, activeCatId }) => {
  const { getCategoryLoading, categoryList } = useAppSelector((state) => state.category);
  const dispatch = useAppDispatch();
  const [search, setSearch] = useState("");

  const columnDefs = useMemo<ColDef[]>(
    () => [
      {
        headerName: "#",
        valueGetter: "node.rowIndex + 1",
        sortable: false,
        filter: false,
        width: 70,
        maxWidth: 70,
      },
      {
        headerName: "Category Name",
        field: "name",
        sortable: true,
        filter: true,
        flex: 1,
        minWidth: 200,
        cellClass: "font-[500]",
        tooltipField: "name",
      },
      {
        headerName: "",
        field: "catId",
        sortable: false,
        filter: false,
        width: 190,
        maxWidth: 190,
        cellRenderer: (params: any) => (
          <div className="flex items-center h-full">
            <Button size="small" variant="text" endIcon={<ChevronRightIcon fontSize="small" />} sx={{ textTransform: "none" }} onClick={() => onViewSubcategories({ catId: params.data.catId, name: params.data.name })}>
              View subcategories
            </Button>
          </div>
        ),
      },
    ],
    [onViewSubcategories]
  );

  const defaultColDef = useMemo<ColDef>(() => ({ filter: true, ...leftAlignedColumn }), []);

  return (
    <div className="h-full flex flex-col">
      <div className="h-[64px] shrink-0 flex items-center justify-between gap-[12px] px-[16px] border-b border-neutral-200 bg-neutral-50">
        <div className="flex items-baseline gap-[8px]">
          <Typography fontSize={16} fontWeight={600} className="text-slate-700">
            Categories
          </Typography>
          <Typography fontSize={12} className="text-slate-500">
            {categoryList?.length ?? 0} records
          </Typography>
        </div>
        <div className="flex items-center gap-[8px]">
          <TextField
            size="small"
            placeholder="Search categories..."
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
              <IconButton onClick={() => dispatch(getCategoryList())} disabled={getCategoryLoading}>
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
          rowData={categoryList || []}
          loading={getCategoryLoading}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          quickFilterText={search}
          getRowStyle={(p) => (activeCatId && p.data?.catId === activeCatId ? { background: "#ecfeff" } : undefined)}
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

export default MasterCategoryList;
