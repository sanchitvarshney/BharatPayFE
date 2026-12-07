import React, {
  useCallback,
  useMemo,
  useRef,
  useState,
  useEffect,
} from "react";
import { AgGridReact } from "@ag-grid-community/react";
import { ClientSideRowModelModule } from "@ag-grid-community/client-side-row-model";
import { ColDef, ModuleRegistry } from "@ag-grid-community/core";
import { RowGroupingModule } from "@ag-grid-enterprise/row-grouping";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BsThreeDotsVertical } from "react-icons/bs";
import { IoDocumentTextSharp } from "react-icons/io5";
import { Switch } from "@/components/ui/switch";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import {
  changeSatatus,
  getLocationAsync,
  getLocationDetails,
} from "@/features/master/location/locationSlice";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import { leftAlignedColumn } from "@/utils/agGridAlignUtils";
import {
  IconButton,
  InputAdornment,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import UnfoldMoreIcon from "@mui/icons-material/UnfoldMore";
import UnfoldLessIcon from "@mui/icons-material/UnfoldLess";
ModuleRegistry.registerModules([ClientSideRowModelModule, RowGroupingModule]);

// TypeScript types for hierarchical data and row data
interface HierarchicalData {
  label: string;
  name: string;
  status: string;
  children?: HierarchicalData[];
}
type Props = {
  setViewLocation?: React.Dispatch<React.SetStateAction<boolean>>;
};

interface RowData {
  orgHierarchy: string[];
  name: string;
  status: React.ReactNode;
  action?: React.ReactNode;
  label?: string;
}

// Utility function to flatten hierarchical data
const flattenHierarchy = (
  data: HierarchicalData[],
  parentHierarchy: string[] = [],
): RowData[] => {
  let result: RowData[] = [];

  data.forEach((item) => {
    const currentHierarchy = [...parentHierarchy, item.name];
    result.push({
      orgHierarchy: currentHierarchy,
      name: item.name,
      status: item.status,
      label: item.label,
    });

    if (item.children && item.children.length > 0) {
      result = result.concat(flattenHierarchy(item.children, currentHierarchy));
    }
  });

  return result;
};

// Toggles location status in place; reverts the switch if the request fails
const StatusCell: React.FC<any> = ({ value, data }) => {
  const dispatch = useAppDispatch();
  const [active, setActive] = useState<boolean>(value === "ACTIVE");
  const [saving, setSaving] = useState(false);

  useEffect(() => setActive(value === "ACTIVE"), [value]);

  return (
    <div className="flex items-center gap-[10px] h-full">
      <Switch
        checked={active}
        disabled={saving}
        onCheckedChange={(next) => {
          setActive(next);
          setSaving(true);
          dispatch(changeSatatus({ key: data?.label, value: next ? "1" : "0" }))
            .then((res: any) => {
              if (!res.payload?.data?.success) setActive(!next);
            })
            .finally(() => setSaving(false));
        }}
        className="data-[state=checked]:bg-cyan-700"
      />
      <span
        className={`text-[12px] font-[500] ${active ? "text-green-700" : "text-slate-400"}`}
      >
        {active ? "Active" : "Inactive"}
      </span>
    </div>
  );
};

const TreeDataLocation: React.FC<Props> = ({ setViewLocation }) => {
  const gridRef = useRef<AgGridReact>(null);
  const [rowData, setRowData] = useState<RowData[]>([]);
  const [search, setSearch] = useState("");
  const { getLocationLoading, createLocationData } = useAppSelector(
    (state) => state.location,
  );
  const dispatch = useAppDispatch();
  const [columnDefs] = useState<ColDef[]>([
    { field: "name", ...leftAlignedColumn },
    { field: "label", hide: true },
    {
      headerName: "Status",
      field: "status",
      sortable: true,
      filter: false,
      ...leftAlignedColumn,
      cellRenderer: StatusCell,
      getQuickFilterText: (p: any) =>
        p.value === "ACTIVE" ? "active" : "inactive",
      minWidth: 160,
      maxWidth: 200,
    },
    {
      headerName: "Action",
      field: "action",
      ...leftAlignedColumn,
      cellRenderer: (params: any) => (
        <DropdownMenu>
          <div className="flex items-center px-[20px] h-full">
            <DropdownMenuTrigger className="p-[5px] focus-visible::ring-slate-300 ">
              <BsThreeDotsVertical className="font-[600] text-[20px] text-slate-600" />
            </DropdownMenuTrigger>
          </div>
          <DropdownMenuContent className="w-[170px]">
            <DropdownMenuItem
              className="flex items-center gap-[10px] text-slate-600"
              onSelect={() => {
                setViewLocation && setViewLocation(true);
                dispatch(getLocationDetails(params?.data?.label));
              }}
            >
              <IoDocumentTextSharp className="h-[18px] w-[18px] text-slate-500" />
              View Details
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
      sortable: false,
      filter: false,
      maxWidth: 120,
    },
  ]);

  const defaultColDef = useMemo<ColDef>(
    () => ({
      flex: 1,
      suppressHeaderMenuButton: true,
      filter: true,
    }),
    [],
  );

  const autoGroupColumnDef = useMemo<ColDef>(
    () => ({
      headerName: "Location Hierarchy",
      minWidth: 300,
      cellStyle: { paddingLeft: "10px", fontSize: "14px" },

      cellRendererParams: {
        suppressCount: true,
      },
    }),
    [],
  );

  const getDataPath = useCallback((data: RowData) => {
    return data.orgHierarchy;
  }, []);

  // Load and set the data on component mount
  const loadLocations = useCallback(() => {
    dispatch(getLocationAsync()).then((response: any) => {
      if (response.payload?.data?.success) {
        setRowData(flattenHierarchy(response.payload.data.data ?? []));
      }
    });
  }, [dispatch]);

  useEffect(() => {
    loadLocations();
  }, [createLocationData, loadLocations]);
  return (
    <div className="h-full flex flex-col">
      <div className="h-[64px] shrink-0 flex items-center justify-between gap-[12px] px-[16px] border-b border-neutral-200 bg-neutral-50">
        <div className="flex items-baseline gap-[8px]">
          <Typography fontSize={16} fontWeight={600} className="text-slate-700">
            Locations
          </Typography>
          <Typography fontSize={12} className="text-slate-500">
            {rowData.length} records
          </Typography>
        </div>
        <div className="flex items-center gap-[4px]">
          <TextField
            size="small"
            placeholder="Search locations..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ width: 240, background: "white", mr: 0.5 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
          />
          <Tooltip title="Expand all">
            <IconButton onClick={() => gridRef.current?.api.expandAll()}>
              <UnfoldMoreIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Collapse all">
            <IconButton onClick={() => gridRef.current?.api.collapseAll()}>
              <UnfoldLessIcon />
            </IconButton>
          </Tooltip>
          <Tooltip title="Refresh">
            <span>
              <IconButton onClick={loadLocations} disabled={getLocationLoading}>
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
          loading={getLocationLoading}
          ref={gridRef}
          rowData={rowData}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          autoGroupColumnDef={autoGroupColumnDef}
          treeData={true}
          groupDefaultExpanded={-1}
          suppressCellFocus={true}
          getDataPath={getDataPath}
          quickFilterText={search}
          excludeChildrenWhenTreeDataFiltering={false}
        />
      </div>
    </div>
  );
};
export default TreeDataLocation;
