import React, { useEffect } from "react";
import RefreshIcon from "@mui/icons-material/Refresh";
import SaveIcon from "@mui/icons-material/Save";
import StraightenIcon from "@mui/icons-material/Straighten";
import MasterUomTable from "@/table/master/MasterUomTable";
import { useForm, SubmitHandler } from "react-hook-form";
import { UOM } from "@/features/master/UOM/UOMType";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { createUomAsync, getUOMAsync } from "@/features/master/UOM/UOMSlice";
import { useToast } from "@/components/ui/use-toast";
import { Button, TextField, Typography } from "@mui/material";
import LoadingButton from "@mui/lab/LoadingButton";

const UNIT_MAX = 20;
const SPEC_MAX = 200;

const MasterUOM: React.FC = () => {
  const dispatch = useAppDispatch();
  const { createUOMloading } = useAppSelector((state) => state.uom);
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<UOM>({ defaultValues: { uom: "", description: "" }, mode: "onTouched" });

  const specLength = watch("description")?.length ?? 0;

  const onSubmit: SubmitHandler<UOM> = (data) => {
    const payload: UOM = { uom: data.uom.trim(), description: data.description.trim() };
    dispatch(createUomAsync(payload)).then((res: any) => {
      if (res.payload?.data?.success) {
        reset();
        dispatch(getUOMAsync());
        toast({
          description: res.payload.data.message,
          variant: "success",
          className: "font-[500]",
        });
      }
    });
  };

  useEffect(() => {
    dispatch(getUOMAsync());
  }, []);

  const notBlank = (v: string) => v.trim().length > 0 || "Cannot be empty";

  return (
    <div className="h-[calc(100vh-50px)] grid grid-cols-1 lg:grid-cols-[420px_1fr] bg-white overflow-y-auto lg:overflow-hidden">
      {/* Form panel */}
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col lg:h-full min-h-0 border-b lg:border-b-0 lg:border-r border-neutral-300" noValidate>
        <div className="flex items-center gap-[12px] px-[20px] h-[64px] border-b border-neutral-200 bg-neutral-50">
          <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
            <StraightenIcon fontSize="small" />
          </div>
          <div>
            <Typography component="h1" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
              Create UOM
            </Typography>
            <Typography fontSize={12} className="text-slate-500">
              Add a new unit of measurement
            </Typography>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto px-[20px] py-[24px] flex flex-col gap-[24px]">
          <TextField
            fullWidth
            required
            label="Unit"
            placeholder="e.g. PCS, KG, MTR"
            autoFocus
            inputProps={{ maxLength: UNIT_MAX }}
            error={!!errors.uom}
            helperText={errors.uom?.message}
            {...register("uom", { required: "Unit is required", validate: notBlank })}
          />
          <TextField
            fullWidth
            required
            multiline
            minRows={4}
            maxRows={8}
            label="Specification"
            placeholder="Describe what this unit represents"
            inputProps={{ maxLength: SPEC_MAX }}
            error={!!errors.description}
            helperText={
              <span className="flex justify-between gap-[10px]">
                <span>{errors.description?.message ?? ""}</span>
                <span>
                  {specLength}/{SPEC_MAX}
                </span>
              </span>
            }
            {...register("description", { required: "Specification is required", validate: notBlank })}
          />
        </div>

        <div className="h-[60px] flex items-center justify-end gap-[10px] px-[20px] border-t border-neutral-200 bg-neutral-50">
          <Button startIcon={<RefreshIcon fontSize="small" />} onClick={() => reset()} variant="outlined" color="error" disabled={!isDirty || createUOMloading}>
            Reset
          </Button>
          <LoadingButton startIcon={<SaveIcon fontSize="small" />} loadingPosition="start" type="submit" variant="contained" loading={createUOMloading}>
            Submit
          </LoadingButton>
        </div>
      </form>

      {/* Table panel */}
      <div className="h-[600px] lg:h-full min-h-0">
        <MasterUomTable />
      </div>
    </div>
  );
};

export default MasterUOM;
