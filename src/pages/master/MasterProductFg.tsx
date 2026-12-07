import React, { useEffect, useState } from "react";

import MasterProductFgTable from "@/table/master/MasterProductFgTable";
import MasterFGproductUpdateDrawer from "@/components/Drawers/master/MasterFGproductUpdateDrawer";
import MasterFGproductViewDrawer from "@/components/Drawers/master/MasterFGproductViewDrawer";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { createProductAsync, getProductsAsync } from "@/features/master/products/productSlice";
import { getUOMAsync } from "@/features/master/UOM/UOMSlice";
import { useForm, SubmitHandler, Controller } from "react-hook-form";
import { Autocomplete, Button, TextField, Typography } from "@mui/material";
import LoadingButton from "@mui/lab/LoadingButton";
import SaveIcon from "@mui/icons-material/Save";
import RefreshIcon from "@mui/icons-material/Refresh";
import Inventory2Icon from "@mui/icons-material/Inventory2";
import { showToast } from "@/utils/toasterContext";

export type createProductdata = {
  p_name: string;
  p_sku: string;
  units_id: { units_id: string; units_name: string } | null;
};

const SKU_MAX = 50;
const NAME_MAX = 200;

const notBlank = (v: string) => (v ?? "").trim().length > 0 || "Cannot be empty";

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Typography fontSize={12} fontWeight={600} className="uppercase tracking-wide text-slate-500">
    {children}
  </Typography>
);

const MasterProductFg: React.FC = () => {
  const [viewProduct, setViwProduct] = useState<boolean>(false);
  const [editProduct, setEditProduct] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isDirty },
  } = useForm<createProductdata>({
    mode: "onTouched",
    defaultValues: {
      p_name: "",
      p_sku: "",
      units_id: null,
    },
  });

  const dispatch = useAppDispatch();
  const { UOM, getUOMloading } = useAppSelector((state) => state.uom);
  const { createProductLoading } = useAppSelector((state) => state.product);

  const onSubmit: SubmitHandler<createProductdata> = (data) => {
    if (!data.units_id) return showToast("Please select a UOM", "error");
    const newdata = {
      p_name: data.p_name.trim(),
      p_sku: data.p_sku.trim(),
      units_id: data.units_id.units_id,
    };

    dispatch(createProductAsync(newdata)).then((res: any) => {
      if (res.payload?.data?.success) {
        reset();
        dispatch(getProductsAsync());
        showToast(res.payload.data.message, "success");
      }
    });
  };

  useEffect(() => {
    dispatch(getProductsAsync());
    dispatch(getUOMAsync());
  }, [dispatch]);

  return (
    <>
      <MasterFGproductUpdateDrawer open={editProduct} setOpen={setEditProduct} />
      <MasterFGproductViewDrawer open={viewProduct} setOpen={setViwProduct} />

      <div className="h-[calc(100vh-100px)] grid grid-cols-1 lg:grid-cols-[420px_1fr] bg-white overflow-y-auto lg:overflow-hidden">
        {/* Form panel */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col lg:h-full min-h-0 border-b lg:border-b-0 lg:border-r border-neutral-300">
          <div className="h-[64px] shrink-0 flex items-center gap-[12px] px-[20px] border-b border-neutral-200 bg-neutral-50">
            <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <Inventory2Icon fontSize="small" />
            </div>
            <div>
              <Typography component="h1" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
                Add New FG
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                Create a finished goods product
              </Typography>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-[20px] py-[20px] flex flex-col gap-[24px]">
            <div className="flex flex-col gap-[16px]">
              <SectionLabel>Product Details</SectionLabel>
              <TextField
                fullWidth
                required
                autoFocus
                label="Product Name"
                placeholder="Enter product name"
                inputProps={{ maxLength: NAME_MAX }}
                error={!!errors.p_name}
                helperText={errors.p_name?.message}
                {...register("p_name", { required: "Product name is required", validate: notBlank })}
              />
              <div className="grid grid-cols-2 gap-[16px]">
                <TextField
                  fullWidth
                  required
                  label="Product SKU"
                  placeholder="e.g. BP-FG-001"
                  inputProps={{ maxLength: SKU_MAX }}
                  error={!!errors.p_sku}
                  helperText={errors.p_sku?.message ?? " "}
                  {...register("p_sku", { required: "SKU is required", validate: notBlank })}
                />
                <Controller
                  name="units_id"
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
                      renderInput={(params) => <TextField {...params} required label="UOM" error={!!errors.units_id} helperText={errors.units_id?.message ?? " "} />}
                    />
                  )}
                />
              </div>
            </div>
          </div>

          <div className="h-[60px] shrink-0 flex items-center justify-end gap-[10px] px-[20px] border-t border-neutral-200 bg-neutral-50">
            <Button type="button" onClick={() => reset()} startIcon={<RefreshIcon fontSize="small" />} variant="outlined" color="error" disabled={!isDirty || createProductLoading}>
              Reset
            </Button>
            <LoadingButton loadingPosition="start" variant="contained" loading={createProductLoading} type="submit" startIcon={<SaveIcon fontSize="small" />}>
              Submit
            </LoadingButton>
          </div>
        </form>

        {/* Table panel */}
        <div className="h-[600px] lg:h-full min-h-0">
          <MasterProductFgTable setUpdateProduct={setEditProduct} setViewProduct={setViwProduct} />
        </div>
      </div>
    </>
  );
};

export default MasterProductFg;
