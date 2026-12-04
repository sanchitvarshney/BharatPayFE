import { Icons } from "@/components/icons";
import SelectCategory, { CategoryType } from "@/components/reusable/SelectCategory.";
import { createCategory, createSubCategory, getCategoryList, getSubCategoryList } from "@/features/master/Category/CategorySlice";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import MasterCategoryList from "@/table/master/MasterCategoryList";
import MasterSubCategoryListTable from "@/table/master/MasterSubCategoryListTable";
import { LoadingButton } from "@mui/lab";
import { Button, Drawer, IconButton, ToggleButton, ToggleButtonGroup, Tooltip, Typography } from "@mui/material";
import TextField from "@mui/material/TextField";
import CategoryIcon from "@mui/icons-material/Category";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import FolderOutlinedIcon from "@mui/icons-material/FolderOutlined";
import SubdirectoryArrowRightIcon from "@mui/icons-material/SubdirectoryArrowRight";
import RefreshIcon from "@mui/icons-material/Refresh";
import React, { useCallback, useEffect, useState } from "react";

type Mode = "category" | "subcategory";
type SelectedCategory = { catId: string; name: string };

const NAME_MAX = 100;

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Typography fontSize={12} fontWeight={600} className="uppercase tracking-wide text-slate-500">
    {children}
  </Typography>
);

const MasterCategory: React.FC = () => {
  const dispatch = useAppDispatch();
  const { createCategoryLoading, createSubCategoryLoading, subCategoryList, getSubCategoryLoading } = useAppSelector((state) => state.category);

  const [mode, setMode] = useState<Mode>("category");
  const [parent, setParent] = useState<CategoryType | null>(null);
  const [name, setName] = useState<string>("");
  const [touched, setTouched] = useState<{ name: boolean; parent: boolean }>({ name: false, parent: false });
  const [selected, setSelected] = useState<SelectedCategory | null>(null);

  const loading = createCategoryLoading || createSubCategoryLoading;
  const isSub = mode === "subcategory";
  const nameError = touched.name && !name.trim() ? `${isSub ? "Subcategory" : "Category"} name is required` : "";
  const parentError = isSub && touched.parent && !parent ? "Parent category is required" : "";
  const isDirty = !!name || !!parent;

  useEffect(() => {
    dispatch(getCategoryList());
  }, []);

  const resetForm = () => {
    setName("");
    setParent(null);
    setTouched({ name: false, parent: false });
  };

  const onModeChange = (_: React.MouseEvent<HTMLElement>, value: Mode | null) => {
    if (!value) return;
    setMode(value);
    resetForm();
  };

  const openSubcategories = useCallback(
    (cat: SelectedCategory) => {
      setSelected(cat);
      dispatch(getSubCategoryList(cat.catId));
    },
    [dispatch]
  );

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, parent: true });
    const trimmed = name.trim();
    if (!trimmed || (isSub && !parent)) return;

    if (!isSub) {
      dispatch(createCategory(trimmed)).then((res: any) => {
        if (res.payload?.data?.success) {
          resetForm();
          dispatch(getCategoryList());
        }
      });
      return;
    }

    const parentId = parent!.catId;
    dispatch(createSubCategory({ catId: parentId, subCategory: trimmed })).then((res: any) => {
      if (res.payload?.data?.success) {
        resetForm();
        // keep the open drawer in sync if it shows this parent
        if (selected?.catId === parentId) dispatch(getSubCategoryList(parentId));
      }
    });
  };

  return (
    <>
      {/* Subcategory drawer */}
      <Drawer anchor="right" open={!!selected} onClose={() => setSelected(null)} PaperProps={{ sx: { width: { xs: "100%", sm: 480 } } }}>
        <div className="h-full flex flex-col">
          <div className="h-[64px] shrink-0 flex items-center gap-[12px] px-[16px] border-b border-neutral-200 bg-neutral-50">
            <div className="h-[36px] w-[36px] shrink-0 rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <FolderOutlinedIcon fontSize="small" />
            </div>
            <div className="min-w-0 flex-1">
              <Typography fontSize={17} fontWeight={600} className="text-slate-700 leading-tight truncate">
                {selected?.name}
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                {getSubCategoryLoading ? "Loading…" : `${subCategoryList?.length ?? 0} subcategories`}
              </Typography>
            </div>
            <Tooltip title="Refresh">
              <span>
                <IconButton onClick={() => selected && dispatch(getSubCategoryList(selected.catId))} disabled={getSubCategoryLoading}>
                  <RefreshIcon />
                </IconButton>
              </span>
            </Tooltip>
            <Tooltip title="Close">
              <IconButton onClick={() => setSelected(null)}>
                <Icons.close />
              </IconButton>
            </Tooltip>
          </div>
          <div className="flex-1 min-h-0">
            <MasterSubCategoryListTable />
          </div>
          <div className="h-[60px] shrink-0 flex items-center justify-end px-[16px] border-t border-neutral-200 bg-neutral-50">
            <Button
              size="small"
              variant="contained"
              startIcon={<Icons.add fontSize="small" />}
              onClick={() => {
                if (!selected) return;
                setMode("subcategory");
                setName("");
                setTouched({ name: false, parent: false });
                setParent({ catId: selected.catId, name: selected.name });
                setSelected(null);
              }}
            >
              Add Subcategory
            </Button>
          </div>
        </div>
      </Drawer>

      <div className="h-[calc(100vh-50px)] grid grid-cols-1 lg:grid-cols-[400px_1fr] bg-white overflow-y-auto lg:overflow-hidden">
        {/* Form panel */}
        <form onSubmit={onSubmit} noValidate className="flex flex-col lg:h-full min-h-0 border-b lg:border-b-0 lg:border-r border-neutral-300">
          <div className="h-[64px] shrink-0 flex items-center gap-[12px] px-[20px] border-b border-neutral-200 bg-neutral-50">
            <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <CategoryIcon fontSize="small" />
            </div>
            <div>
              <Typography component="h1" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
                Master Category
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                Create categories and subcategories
              </Typography>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-[20px] py-[20px] flex flex-col gap-[24px]">
            <div className="flex flex-col gap-[12px]">
              <SectionLabel>Type</SectionLabel>
              <ToggleButtonGroup value={mode} exclusive onChange={onModeChange} fullWidth size="small" color="primary">
                <ToggleButton value="category" sx={{ textTransform: "none", gap: "6px" }}>
                  <AccountTreeIcon fontSize="small" /> Category
                </ToggleButton>
                <ToggleButton value="subcategory" sx={{ textTransform: "none", gap: "6px" }}>
                  <SubdirectoryArrowRightIcon fontSize="small" /> Subcategory
                </ToggleButton>
              </ToggleButtonGroup>
            </div>

            <div className="flex flex-col gap-[16px]">
              <SectionLabel>{isSub ? "Subcategory Details" : "Category Details"}</SectionLabel>
              {isSub && (
                <div onBlur={() => setTouched((t) => ({ ...t, parent: true }))}>
                  <SelectCategory label="Parent Category" required value={parent} onChange={setParent} error={!!parentError} helperText={parentError || null} />
                </div>
              )}
              <TextField
                key={mode}
                fullWidth
                required
                autoFocus
                label={isSub ? "Subcategory Name" : "Category Name"}
                placeholder={isSub ? "e.g. Resistors" : "e.g. Electronics"}
                value={name}
                onChange={(e) => setName(e.target.value)}
                onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                error={!!nameError}
                helperText={
                  <span className="flex justify-between gap-[10px]">
                    <span>{nameError}</span>
                    <span>
                      {name.length}/{NAME_MAX}
                    </span>
                  </span>
                }
                inputProps={{ maxLength: NAME_MAX }}
              />
            </div>
          </div>

          <div className="h-[60px] shrink-0 flex items-center justify-end gap-[10px] px-[20px] border-t border-neutral-200 bg-neutral-50">
            <Button type="button" variant="outlined" color="error" startIcon={<RefreshIcon fontSize="small" />} onClick={resetForm} disabled={!isDirty || loading}>
              Reset
            </Button>
            <LoadingButton type="submit" loading={loading} loadingPosition="start" variant="contained" startIcon={<Icons.add />}>
              {isSub ? "Create Subcategory" : "Create Category"}
            </LoadingButton>
          </div>
        </form>

        {/* Table panel */}
        <div className="h-[600px] lg:h-full min-h-0">
          <MasterCategoryList onViewSubcategories={openSubcategories} activeCatId={selected?.catId} />
        </div>
      </div>
    </>
  );
};

export default MasterCategory;
