import React, { useState } from "react";
import MasterLocationViewDrawer from "@/components/Drawers/master/MasterLocationViewDrawer";
import { useForm, SubmitHandler, Controller } from "react-hook-form";
import TreeDataLocation from "@/table/master/TreeDataLocation";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { createLocationAsync } from "@/features/master/location/locationSlice";
import { Button, FormControl, FormHelperText, InputLabel, MenuItem, Select, TextField, Typography } from "@mui/material";
import SelectLocation, { LocationType } from "@/components/reusable/SelectLocation";
import LoadingButton from "@mui/lab/LoadingButton";
import SaveIcon from "@mui/icons-material/Save";
import RefreshIcon from "@mui/icons-material/Refresh";
import PlaceIcon from "@mui/icons-material/Place";

type FormType = {
  name: string;
  address: string;
  parent: LocationType | null;
  type: string;
};

const NAME_MAX = 100;
const ADDRESS_MAX = 300;

const notBlank = (v: string) => (v ?? "").trim().length > 0 || "Cannot be empty";

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Typography fontSize={12} fontWeight={600} className="uppercase tracking-wide text-slate-500">
    {children}
  </Typography>
);

const MasterLocation: React.FC = () => {
  const [viewLocation, setViwLocation] = useState<boolean>(false);
  const { createLocationLoading } = useAppSelector((state) => state.location);
  const dispatch = useAppDispatch();
  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<FormType>({
    mode: "onTouched",
    defaultValues: {
      name: "",
      address: "",
      parent: null,
      type: "",
    },
  });

  const addressLength = watch("address")?.length ?? 0;

  const onSubmit: SubmitHandler<FormType> = (data) => {
    const newdata = {
      name: data.name.trim(),
      address: data.address.trim(),
      parent: data.parent!.id,
      type: data.type,
    };
    dispatch(createLocationAsync(newdata)).then((res: any) => {
      if (res.payload?.data?.success) {
        reset();
      }
    });
  };

  return (
    <>
      <MasterLocationViewDrawer open={viewLocation} setOpen={setViwLocation} />
      <div className="h-[calc(100vh-50px)] grid grid-cols-1 lg:grid-cols-[420px_1fr] bg-white overflow-y-auto lg:overflow-hidden">
        {/* Form panel */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col lg:h-full min-h-0 border-b lg:border-b-0 lg:border-r border-neutral-300">
          <div className="h-[64px] shrink-0 flex items-center gap-[12px] px-[20px] border-b border-neutral-200 bg-neutral-50">
            <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <PlaceIcon fontSize="small" />
            </div>
            <div>
              <Typography component="h1" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
                Add Location
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                Fields marked * are required
              </Typography>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-[20px] py-[20px] flex flex-col gap-[24px]">
            <div className="flex flex-col gap-[16px]">
              <SectionLabel>Location Details</SectionLabel>
              <TextField
                fullWidth
                required
                autoFocus
                label="Location Name"
                placeholder="e.g. Store A, Rack 01"
                inputProps={{ maxLength: NAME_MAX }}
                error={!!errors.name}
                helperText={errors.name?.message}
                {...register("name", { required: "Location name is required", validate: notBlank })}
              />
              <Controller
                name="parent"
                control={control}
                rules={{ required: "Parent location is required" }}
                render={({ field }) => (
                  <SelectLocation
                    label="Parent Location"
                    varient="outlined"
                    size="medium"
                    required
                    value={field.value}
                    onChange={field.onChange}
                    error={!!errors.parent}
                    helperText={errors.parent?.message}
                  />
                )}
              />
              <Controller
                name="type"
                control={control}
                rules={{ required: "Location type is required" }}
                render={({ field }) => (
                  <FormControl fullWidth required error={!!errors.type}>
                    <InputLabel id="location-type-label">Location Type</InputLabel>
                    <Select {...field} labelId="location-type-label" label="Location Type">
                      <MenuItem value="1">Storable</MenuItem>
                      <MenuItem value="0">Non-Storable</MenuItem>
                    </Select>
                    {errors.type && <FormHelperText>{errors.type.message}</FormHelperText>}
                  </FormControl>
                )}
              />
            </div>

            <div className="flex flex-col gap-[16px]">
              <SectionLabel>Address</SectionLabel>
              <TextField
                fullWidth
                required
                multiline
                minRows={3}
                maxRows={6}
                label="Address"
                placeholder="Full address of this location"
                inputProps={{ maxLength: ADDRESS_MAX }}
                error={!!errors.address}
                helperText={
                  <span className="flex justify-between gap-[10px]">
                    <span>{errors.address?.message ?? ""}</span>
                    <span>
                      {addressLength}/{ADDRESS_MAX}
                    </span>
                  </span>
                }
                {...register("address", { required: "Address is required", validate: notBlank })}
              />
            </div>
          </div>

          <div className="h-[60px] shrink-0 flex items-center justify-end gap-[10px] px-[20px] border-t border-neutral-200 bg-neutral-50">
            <Button onClick={() => reset()} type="button" startIcon={<RefreshIcon fontSize="small" />} variant="outlined" color="error" disabled={!isDirty || createLocationLoading}>
              Reset
            </Button>
            <LoadingButton type="submit" loadingPosition="start" loading={createLocationLoading} startIcon={<SaveIcon fontSize="small" />} variant="contained">
              Submit
            </LoadingButton>
          </div>
        </form>

        {/* Tree panel */}
        <div className="h-[600px] lg:h-full min-h-0">
          <TreeDataLocation setViewLocation={setViwLocation} />
        </div>
      </div>
    </>
  );
};

export default MasterLocation;
