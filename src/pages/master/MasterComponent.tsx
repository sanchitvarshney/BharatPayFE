import MsterComponentsMaterialListTable from "@/table/master/MsterComponentsMaterialListTable";
import React, { useCallback, useEffect, useRef, useState } from "react";
import MasterComponentsUpdateDrawer from "@/components/Drawers/master/MasterComponentsUpdateDrawer";
import MasterComponentsUplaodImageDrawer from "@/components/Drawers/master/MasterComponentsUplaodImageDrawer";
import MasterComponnetsViewImageDrawer from "@/components/Drawers/master/MasterComponnetsViewImageDrawer";
import { Checkbox } from "@/components/ui/checkbox";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { createComponentAsync, getComponentsAsync, getGroupsAsync } from "@/features/master/component/componentSlice";
import { getUOMAsync } from "@/features/master/UOM/UOMSlice";
import { useForm, SubmitHandler, Controller } from "react-hook-form";
import { Autocomplete, Button, IconButton, InputAdornment, TextField, Tooltip, Typography } from "@mui/material";
import LoadingButton from "@mui/lab/LoadingButton";
import RefreshIcon from "@mui/icons-material/Refresh";
import SaveIcon from "@mui/icons-material/Save";
import SearchIcon from "@mui/icons-material/Search";
import CategoryIcon from "@mui/icons-material/Category";
import { showToast } from "@/utils/toasterContext";
import { AgGridReact } from "@ag-grid-community/react";
import { Icons } from "@/components/icons";

type OptionType = {
  id: string;
  text: string;
};
export type createComponentdata = {
  component: string;
  part: string;
  uom: { units_id: string; units_name: string } | null;
  group: OptionType | null;
  notes: string;
  module: { id: string; text: string } | null;
  hsn: string;
};

const moduleOptions = [
  { id: "BPE", text: "BPe" },
  { id: "MSC", text: "MSc" },
];

const notBlank = (v: string) => (v ?? "").trim().length > 0 || "Cannot be empty";

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Typography fontSize={12} fontWeight={600} className="uppercase tracking-wide text-slate-500">
    {children}
  </Typography>
);

const MasterComponent: React.FC = () => {
  const [update, setUpadte] = useState<boolean>(false);
  const [viewImage, setViewImage] = useState<boolean>(false);
  const [uploadImage, setUploadImage] = useState<boolean>(false);
  const [search, setSearch] = useState<string>("");
  const dispatch = useAppDispatch();
  const gridRef = useRef<AgGridReact<any>>(null);
  const {
    register,
    watch,
    setValue,
    handleSubmit,
    control,
    reset,
    formState: { errors, isDirty },
  } = useForm<createComponentdata>({
    mode: "onTouched",
    defaultValues: {
      component: "",
      part: "",
      uom: null,
      group: null,
      notes: "",
      module: null,
      hsn: "",
    },
  });

  const { UOM, getUOMloading } = useAppSelector((state) => state.uom);
  const { createComponentLoading, component, getComponentLoading } = useAppSelector((state) => state.component);

  const isBPE = watch("module")?.id === "BPE";
  const totalComponents = component?.components?.length ?? 0;

  const onSubmit: SubmitHandler<createComponentdata> = (data) => {
    if (!data.uom) return showToast("Please select a UOM", "error");
    const newdata = {
      name: data.component.trim(),
      description: data.notes.trim(),
      uom: data.uom.units_id,
      compFor: data.module?.id,
      part: isBPE ? data.part.trim() : "",
      hsn: data.hsn.trim(),
    };
    dispatch(createComponentAsync(newdata)).then((res: any) => {
      if (res.payload?.data?.success) {
        reset();
        dispatch(getComponentsAsync());
        showToast(res.payload.data.message, "success");
      }
    });
  };

  const onBtExport = useCallback(() => {
    if (!component) return;
    gridRef.current?.api.exportDataAsExcel({ sheetName: "Components", fileName: "Master_Components.xlsx" });
  }, [component]);

  useEffect(() => {
    dispatch(getComponentsAsync());
    dispatch(getUOMAsync());
    dispatch(getGroupsAsync());
  }, []);

  return (
    <>
      {/* drawers */}
      <MasterComponentsUpdateDrawer open={update} setOpen={setUpadte} />
      <MasterComponentsUplaodImageDrawer open={uploadImage} setOpen={setUploadImage} />
      <MasterComponnetsViewImageDrawer open={viewImage} setOpen={setViewImage} />

      <div className="h-[calc(100vh-100px)] grid grid-cols-1 lg:grid-cols-[480px_1fr] bg-white overflow-y-auto lg:overflow-hidden">
        {/* Form panel */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col lg:h-full min-h-0 border-b lg:border-b-0 lg:border-r border-neutral-300">
          <div className="h-[64px] shrink-0 flex items-center gap-[12px] px-[20px] border-b border-neutral-200 bg-neutral-50">
            <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <CategoryIcon fontSize="small" />
            </div>
            <div>
              <Typography component="h1" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
                Add New Component
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                Fields marked * are required
              </Typography>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-[20px] py-[20px] flex flex-col gap-[24px]">
            {/* Classification */}
            <div className="flex flex-col gap-[16px]">
              <SectionLabel>Classification</SectionLabel>
              <div className="grid grid-cols-2 gap-[16px]">
                <Controller
                  name="module"
                  control={control}
                  rules={{ required: "Select a module" }}
                  render={({ field }) => (
                    <Autocomplete
                      value={field.value}
                      options={moduleOptions}
                      getOptionLabel={(option) => option.text}
                      isOptionEqualToValue={(option, value) => option.id === value.id}
                      onChange={(_, value) => {
                        field.onChange(value);
                        if (value?.id !== "BPE") setValue("part", "");
                      }}
                      onBlur={field.onBlur}
                      renderInput={(params) => (
                        <TextField {...params} required label="Module" error={!!errors.module} helperText={errors.module?.message ?? " "} />
                      )}
                    />
                  )}
                />
                <TextField
                  fullWidth
                  label="Part Code"
                  placeholder={isBPE ? "Enter part code" : ""}
                  disabled={!isBPE}
                  error={!!errors.part}
                  {...register("part")}
                />
              </div>
            </div>

            {/* Details */}
            <div className="flex flex-col gap-[16px]">
              <SectionLabel>Details</SectionLabel>
              <TextField
                fullWidth
                required
                label="Component Name"
                error={!!errors.component}
                helperText={errors.component?.message}
                {...register("component", { required: "Component name is required", validate: notBlank })}
              />
              <div className="grid grid-cols-2 gap-[16px]">
                <Controller
                  name="uom"
                  control={control}
                  rules={{ required: "Select a unit" }}
                  render={({ field }) => (
                    <Autocomplete
                      loading={getUOMloading}
                      value={field.value}
                      options={UOM ?? []}
                      getOptionLabel={(option) => option.units_name}
                      isOptionEqualToValue={(option, value) => option.units_id === value.units_id}
                      onChange={(_, value) => field.onChange(value)}
                      onBlur={field.onBlur}
                      renderInput={(params) => <TextField {...params} required label="UOM" error={!!errors.uom} helperText={errors.uom?.message ?? " "} />}
                    />
                  )}
                />
                <TextField
                  fullWidth
                  label="HSN Code"
                  placeholder="e.g. 85423100"
                  inputProps={{ inputMode: "numeric" }}
                  error={!!errors.hsn}
                  helperText={errors.hsn?.message ?? " "}
                  {...register("hsn")}
                />
              </div>
              <TextField
                fullWidth
                required
                multiline
                minRows={3}
                maxRows={6}
                label="Description"
                error={!!errors.notes}
                helperText={errors.notes?.message}
                {...register("notes", { required: "Description is required", validate: notBlank })}
              />
            </div>
          </div>

          <div className="h-[60px] shrink-0 flex items-center justify-end gap-[10px] px-[20px] border-t border-neutral-200 bg-neutral-50">
            <Button type="button" onClick={() => reset()} startIcon={<RefreshIcon fontSize="small" />} variant="outlined" color="error" disabled={!isDirty || createComponentLoading}>
              Reset
            </Button>
            <LoadingButton loadingPosition="start" loading={createComponentLoading} type="submit" startIcon={<SaveIcon fontSize="small" />} variant="contained">
              Submit
            </LoadingButton>
          </div>
        </form>

        {/* Table panel */}
        <div className="flex flex-col h-[650px] lg:h-full min-h-0">
          <div className="min-h-[64px] shrink-0 flex flex-wrap items-center justify-between gap-[12px] px-[16px] py-[8px] border-b border-neutral-200 bg-neutral-50">
            <div className="flex items-baseline gap-[8px]">
              <Typography fontSize={16} fontWeight={600} className="text-slate-700">
                Components
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                {totalComponents} records
              </Typography>
            </div>

            <div className="flex items-center gap-[12px]">
              <div className="hidden xl:flex items-center gap-[16px]">
                <div className="flex items-center space-x-2">
                  <Checkbox id="showRejected" className="data-[state=checked]:bg-cyan-800 data-[state=checked]:text-[#fff] border-slate-400" disabled />
                  <label htmlFor="showRejected" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-slate-500">
                    Show Rejected
                  </label>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox id="showDisabled" className="data-[state=checked]:bg-cyan-800 data-[state=checked]:text-[#fff] border-slate-400" disabled />
                  <label htmlFor="showDisabled" className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 text-slate-500">
                    Show Disabled
                  </label>
                </div>
              </div>

              <TextField
                size="small"
                placeholder="Search components..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                sx={{ width: 240, background: "white" }}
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
                  <IconButton onClick={() => dispatch(getComponentsAsync())} disabled={getComponentLoading}>
                    <RefreshIcon />
                  </IconButton>
                </span>
              </Tooltip>
              <Button variant="contained" size="small" startIcon={<Icons.download fontSize="small" />} disabled={!totalComponents} onClick={onBtExport}>
                Export
              </Button>
            </div>
          </div>

          <div className="flex-1 min-h-0">
            <MsterComponentsMaterialListTable
              gridRef={gridRef}
              searchText={search}
              setOpen={setUpadte}
              open={update}
              setViewImage={setViewImage}
              setUploadImage={setUploadImage}
              viewImage={viewImage}
              uploadImage={uploadImage}
            />
          </div>
        </div>
      </div>
    </>
  );
};

export default MasterComponent;
