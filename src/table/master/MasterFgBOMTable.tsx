import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AgGridReact } from "ag-grid-react";
import { ColDef, ICellRendererParams, IRowNode } from "ag-grid-community";
import { OverlayNoRowsTemplate } from "@/components/reusable/OverlayNoRowsTemplate";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { changeBomStatus, getFGBomList } from "@/features/master/BOM/BOMSlice";
import CustomLoadingOverlay from "@/components/reusable/CustomLoadingOverlay";
import { Button, CircularProgress, IconButton, InputAdornment, Switch, TextField, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import { Link } from "react-router-dom";
import { Icons } from "@/components/icons";
import { leftAlignedColumn } from "@/utils/agGridAlignUtils";

type Props = {
  edit?: boolean;
  setEdit?: React.Dispatch<React.SetStateAction<boolean>>;
  view?: boolean;
  setView?: React.Dispatch<React.SetStateAction<boolean>>;
  setSelectedProductId: React.Dispatch<React.SetStateAction<string | null>>;
  setBomName: React.Dispatch<React.SetStateAction<string | null>>;
};

type StatusFilter = "all" | "active" | "inactive";

// Toggles a BOM's status in place; reverts the switch if the request fails
const StatusCell: React.FC<ICellRendererParams> = ({ data, node }) => {
  const dispatch = useAppDispatch();
  const [checked, setChecked] = useState<boolean>(Boolean(Number(data?.status)));
  const [saving, setSaving] = useState(false);

  useEffect(() => setChecked(Boolean(Number(data?.status))), [data?.status]);

  const onToggle = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = e.target.checked;
    setChecked(next);
    setSaving(true);
    dispatch(changeBomStatus({ status: next ? 1 : 0, subject: data?.subjectKey }))
      .then((res: any) => {
        if (res.payload?.data?.success) {
          node.setDataValue("status", next ? 1 : 0);
        } else {
          setChecked(!next);
        }
      })
      .finally(() => setSaving(false));
  };

  return (
    <div className="flex items-center gap-[4px] h-full">
      <div className="w-[58px] flex items-center justify-center">{saving ? <CircularProgress size={18} /> : <Switch size="small" checked={checked} onChange={onToggle} inputProps={{ "aria-label": "Toggle BOM status" }} />}</div>
      <span className={`text-[12px] font-[500] ${checked ? "text-green-700" : "text-slate-400"}`}>{checked ? "Active" : "Inactive"}</span>
    </div>
  );
};

const MasterFgBOMTable: React.FC<Props> = () => {
  const dispatch = useAppDispatch();
  const { fgBomList, fgBomListLoading } = useAppSelector((state) => state.bom);
  const gridRef = useRef<AgGridReact<any>>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");

  const counts = useMemo(() => {
    const list = fgBomList ?? [];
    const active = list.filter((r) => Boolean(Number(r?.status))).length;
    return { total: list.length, active, inactive: list.length - active };
  }, [fgBomList]);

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
        headerName: "BOM Name",
        field: "subjectName",
        sortable: true,
        filter: true,
        flex: 2,
        minWidth: 240,
        tooltipField: "subjectName",
        cellRenderer: (params: any) => (
          <Link className="text-cyan-700 font-[500] hover:underline inline-flex items-center" to={`/master-fg-bom/${params?.data?.subjectKey}`}>
            {params?.value}
            <Icons.followLink sx={{ fontSize: "15px", ml: 0.75 }} />
          </Link>
        ),
      },
      {
        headerName: "SKU",
        field: "skuCode",
        sortable: true,
        filter: true,
        flex: 1,
        minWidth: 140,
      },
      {
        headerName: "Created Date",
        field: "insertDate",
        sortable: true,
        filter: true,
        flex: 1,
        minWidth: 160,
      },
      {
        headerName: "Status",
        field: "status",
        sortable: true,
        filter: false,
        width: 150,
        minWidth: 150,
        cellRenderer: StatusCell,
        getQuickFilterText: (p) => (Boolean(Number(p.value)) ? "active" : "inactive"),
      },
    ],
    []
  );

  const defaultColDef = useMemo<ColDef>(() => ({ filter: true, ...leftAlignedColumn }), []);

  const isExternalFilterPresent = useCallback(() => statusFilter !== "all", [statusFilter]);
  const doesExternalFilterPass = useCallback(
    (node: IRowNode) => {
      const active = Boolean(Number(node.data?.status));
      return statusFilter === "active" ? active : !active;
    },
    [statusFilter]
  );

  useEffect(() => {
    gridRef.current?.api?.onFilterChanged();
  }, [statusFilter]);

  const onExport = () => gridRef.current?.api.exportDataAsCsv({ fileName: "FG_BOM_List.csv", columnKeys: ["subjectName", "skuCode", "insertDate", "status"] });

  return (
    <div className="h-full flex flex-col">
      {/* Page header */}
      <div className="h-[64px] shrink-0 flex items-center justify-between gap-[12px] px-[20px] border-b border-neutral-200 bg-neutral-50">
        <div className="flex items-center gap-[12px]">
          <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
            <AccountTreeIcon fontSize="small" />
          </div>
          <div>
            <Typography component="h1" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
              FG BOM
            </Typography>
            <Typography fontSize={12} className="text-slate-500">
              {counts.total} records · {counts.active} active · {counts.inactive} inactive
            </Typography>
          </div>
        </div>
        <Button component={Link} to="/master-bom-create" variant="contained" size="small" startIcon={<Icons.add fontSize="small" />}>
          Create BOM
        </Button>
      </div>

      {/* Toolbar */}
      <div className="min-h-[56px] shrink-0 flex flex-wrap items-center justify-between gap-[12px] px-[16px] py-[8px] border-b border-neutral-200">
        <ToggleButtonGroup size="small" exclusive color="primary" value={statusFilter} onChange={(_, v: StatusFilter | null) => v && setStatusFilter(v)}>
          <ToggleButton value="all" sx={{ textTransform: "none", px: 2 }}>
            All ({counts.total})
          </ToggleButton>
          <ToggleButton value="active" sx={{ textTransform: "none", px: 2 }}>
            Active ({counts.active})
          </ToggleButton>
          <ToggleButton value="inactive" sx={{ textTransform: "none", px: 2 }}>
            Inactive ({counts.inactive})
          </ToggleButton>
        </ToggleButtonGroup>

        <div className="flex items-center gap-[8px]">
          <TextField
            size="small"
            placeholder="Search BOM name, SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ width: 280, background: "white" }}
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
              <IconButton onClick={() => dispatch(getFGBomList("FG"))} disabled={fgBomListLoading}>
                <RefreshIcon />
              </IconButton>
            </span>
          </Tooltip>
          <Button variant="outlined" size="small" startIcon={<Icons.download fontSize="small" />} disabled={!counts.total} onClick={onExport}>
            Export
          </Button>
        </div>
      </div>

      <div className="ag-theme-quartz flex-1 min-h-0">
        <AgGridReact
          ref={gridRef}
          loadingOverlayComponent={CustomLoadingOverlay}
          loading={fgBomListLoading}
          overlayNoRowsTemplate={OverlayNoRowsTemplate}
          suppressCellFocus={true}
          rowData={fgBomList || []}
          getRowId={(p) => String(p.data?.subjectKey ?? p.data?.id)}
          columnDefs={columnDefs}
          defaultColDef={defaultColDef}
          quickFilterText={search}
          isExternalFilterPresent={isExternalFilterPresent}
          doesExternalFilterPass={doesExternalFilterPass}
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

export default MasterFgBOMTable;
