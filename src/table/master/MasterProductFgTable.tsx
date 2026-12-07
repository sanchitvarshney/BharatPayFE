import React, { useMemo, useState } from "react";
import { ColDef } from "ag-grid-community";
import { AgGridReact } from "ag-grid-react";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getProductsAsync } from "@/features/master/products/productSlice";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import { IconButton, InputAdornment, ListItemIcon, Menu, MenuItem, TextField, Tooltip, Typography } from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import EditIcon from "@mui/icons-material/Edit";
import FullscreenIcon from "@mui/icons-material/Fullscreen";
import FileUploadIcon from "@mui/icons-material/FileUpload";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import { leftAlignedColumn } from "@/utils/agGridAlignUtils";
type Props = {
  updateProduct?: boolean;
  setUpdateProduct?: React.Dispatch<React.SetStateAction<boolean>>;
  viewProduct?: boolean;
  setViewProduct?: React.Dispatch<React.SetStateAction<boolean>>;
};

const MasterProductFgTable: React.FC<Props> = ({ setUpdateProduct, setViewProduct }) => {
  const dispatch = useAppDispatch();
  const { products, getProductsLoading } = useAppSelector((state) => state.product);
  const [search, setSearch] = useState("");
  const [anchorEl, setAnchorEl] = React.useState<null | HTMLElement>(null);
  const openMenu = Boolean(anchorEl);
  const handleMenuclick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
    event.currentTarget.focus();
  };
  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const columnDefs: ColDef[] = [
    {
      headerName: "",
      field: "action",
      cellRenderer: () => (
        <>
          <IconButton onClick={handleMenuclick}>
            <MoreVertIcon fontSize="small" />
          </IconButton>
        </>
      ),
      sortable: false,
      filter: false,
      width: 70,
      maxWidth: 70,
    },
    {
      headerName: "#",
      valueGetter: "node.rowIndex + 1",
      sortable: false,
      filter: false,
      width: 70,
      maxWidth: 70,
    },
    // {
    //   headerName: "#",
    //   field: "id",
    //   sortable: true,
    //   filter: false,
    //   maxWidth: 80,
    //   valueGetter: (params: any) => params.node.rowIndex + 1,
    // },
    {
      headerName: "Product Name",
      field: "p_name",
      sortable: true,
      filter: true,
      flex: 2,
      minWidth: 220,
      cellClass: "font-[500]",
      tooltipField: "p_name",
    },
    {
      headerName: "SKU",
      field: "p_sku",
      sortable: true,
      filter: true,
      flex: 1,
      minWidth: 140,
    },
    {
      headerName: "Unit",
      field: "units_name",
      sortable: true,
      filter: true,
      flex: 1,
      minWidth: 100,
    },
  ];
  const defaultColDef = useMemo<ColDef>(() => {
    return {
      filter: true,
      floatingFilter: false,
      ...leftAlignedColumn,
    };
  }, []);
  return (
    <>
      <Menu
        anchorEl={anchorEl}
        id="account-menu"
        open={openMenu}
        onClose={handleMenuClose}
        onClick={handleMenuClose}
        slotProps={{
          paper: {
            elevation: 2,
            sx: {
              overflow: "visible",
              mt: 1.5,
              ml: -2.5,
              border: "1px solid #d3d3d3",
              "& .MuiAvatar-root": {
                width: 32,
                height: 32,
                ml: -0.5,
                mr: 1,
              },
              "&::before": {
                content: '""',
                display: "block",
                position: "absolute",
                top: 0,
                left: 14,
                width: 10,
                height: 10,
                bgcolor: "background.paper",
                transform: "translateY(-50%) rotate(45deg)",
                zIndex: 0,
                borderTop: "1px solid #d3d3d3",
                borderLeft: "1px solid #d3d3d3",
              },
            },
          },
        }}
        transformOrigin={{ horizontal: "left", vertical: "top" }}
        anchorOrigin={{ horizontal: "center", vertical: "bottom" }}
      >
        <MenuItem
          onClick={() => {
            handleMenuClose();
            setUpdateProduct && setUpdateProduct(true);
          }}
        >
          <ListItemIcon>
            <EditIcon fontSize="small" />
          </ListItemIcon>
          Edit
        </MenuItem>

        <MenuItem
          onClick={() => {
            handleMenuClose();
            setViewProduct && setViewProduct(true);
          }}
        >
          <ListItemIcon>
            <FullscreenIcon fontSize="small" />
          </ListItemIcon>
          View
        </MenuItem>
        <MenuItem
          disabled
          onClick={() => {
            handleMenuClose();
          }}
        >
          <ListItemIcon>
            <FileUploadIcon fontSize="small" />
          </ListItemIcon>
          Upload
        </MenuItem>
      </Menu>
      <div className="h-full flex flex-col">
        <div className="h-[64px] shrink-0 flex items-center justify-between gap-[12px] px-[16px] border-b border-neutral-200 bg-neutral-50">
          <div className="flex items-baseline gap-[8px]">
            <Typography fontSize={16} fontWeight={600} className="text-slate-700">
              FG Products
            </Typography>
            <Typography fontSize={12} className="text-slate-500">
              {products?.length ?? 0} records
            </Typography>
          </div>
          <div className="flex items-center gap-[8px]">
            <TextField
              size="small"
              placeholder="Search products..."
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
                <IconButton onClick={() => dispatch(getProductsAsync())} disabled={getProductsLoading}>
                  <RefreshIcon />
                </IconButton>
              </span>
            </Tooltip>
          </div>
        </div>

        <div className="ag-theme-quartz flex-1 min-h-0">
          <AgGridReact
            loadingOverlayComponent={CustomLoadingOverlay}
            overlayNoRowsTemplate={OverlayNoRowsTemplate}
            loading={getProductsLoading}
            suppressCellFocus={true}
            rowData={products}
            columnDefs={columnDefs}
            defaultColDef={defaultColDef}
            quickFilterText={search}
            tooltipShowDelay={300}
            enableCellTextSelection={true}
            pagination={true}
            paginationPageSize={50}
            paginationPageSizeSelector={[20, 50, 100]}
          />
        </div>
      </div>
    </>
  );
};

export default MasterProductFgTable;
