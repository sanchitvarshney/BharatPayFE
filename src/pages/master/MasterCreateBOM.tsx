import MasterBOMCraeteTable from "@/table/master/MasterBOMCraeteTable";
import React, { useCallback, useEffect, useState } from "react";
import MasterBomCraeteFileTable from "@/table/master/MasterBomCraeteFileTable";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { getPertCodesync } from "@/features/production/MaterialRequestWithoutBom/MRRequestWithoutBomSlice";
import { Controller, SubmitHandler, useForm } from "react-hook-form";
import { getSkuAsync } from "@/features/wearhouse/Divicemin/devaiceMinSlice";
import { createBomAsync, resetUploadFileData, uploadfile } from "@/features/master/BOM/BOMSlice";
import { Button, FormControl, FormHelperText, InputLabel, MenuItem, Select, TextField, ToggleButton, ToggleButtonGroup, Typography } from "@mui/material";
import SelectSku, { DeviceType } from "@/components/reusable/SelectSku";
import LoadingButton from "@mui/lab/LoadingButton";
import RefreshIcon from "@mui/icons-material/Refresh";
import SaveIcon from "@mui/icons-material/Save";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import EditNoteIcon from "@mui/icons-material/EditNote";
import UploadFileIcon from "@mui/icons-material/UploadFile";
import DownloadIcon from "@mui/icons-material/Download";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import ConfirmationModel from "@/components/reusable/ConfirmationModel";
import { generateUniqueId } from "@/utils/uniqueid";
import FileUploader from "@/components/reusable/FileUploader";
import { showToast } from "@/utils/toasterContext";
import { Icons } from "@/components/icons";

interface RowData {
  id: string;
  component: { lable: string; value: string } | null;
  category: string;
  status: string;
  qty: number;
  isNew: boolean;
  uom: string;
  remark: string;
  reference: string;
}

type FormState = {
  sku: DeviceType | null;
  type: string;
  remark: string;
  subject: string;
  reference: string;
};

type Method = "manual" | "file";

type BomItems = {
  component: string[];
  qty: string[];
  remark: string[];
  reference: string[];
  category?: string[];
  status?: string[];
};

const REMARK_MAX = 500;

const notBlank = (v: string) => (v ?? "").trim().length > 0 || "Cannot be empty";

const SectionLabel: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Typography fontSize={12} fontWeight={600} className="uppercase tracking-wide text-slate-500">
    {children}
  </Typography>
);

const MasterCraeteBOM: React.FC = () => {
  const [option, setOption] = useState<Method>("manual");
  const [rowData, setRowData] = useState<RowData[]>([]);
  const [alert, setAlert] = useState<boolean>(false);
  const [pendingMethod, setPendingMethod] = useState<Method | null>(null);
  const dispatch = useAppDispatch();
  const { createBomLoading, uploadFileLoading, uploadFileData } = useAppSelector((state) => state.bom);
  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    formState: { errors, isDirty },
  } = useForm<FormState>({
    mode: "onTouched",
    defaultValues: {
      sku: null,
      type: "",
      remark: "",
      subject: "",
      reference: "",
    },
  });

  const remarkLength = watch("remark")?.length ?? 0;
  const hasItems = rowData.length > 0 || !!uploadFileData;
  const itemCount = option === "manual" ? rowData.length : uploadFileData?.length ?? 0;

  const clearAll = () => {
    reset();
    setRowData([]);
    dispatch(resetUploadFileData());
  };

  const addRow = useCallback(() => {
    const newRow: RowData = {
      id: generateUniqueId(),
      component: null,
      qty: 0,
      isNew: true,
      uom: "",
      remark: "",
      reference: "",
      category: "",
      status: "1",
    };
    setRowData((prev) => [newRow, ...prev]);
  }, []);

  // Returns true when any row is missing a component or quantity
  const checkRequiredFields = (data: RowData[]) => {
    const invalidLines = data.map((item, index) => (!item.component || !item.qty ? index + 1 : null)).filter((line): line is number => line !== null);

    if (invalidLines.length > 0) {
      showToast(`Component and quantity are required on line no. ${invalidLines.join(", ")}`, "error");
      return true;
    }
    return false;
  };

  const submitBom = (data: FormState, items: BomItems) => {
    dispatch(
      createBomAsync({
        sku: data.sku!.id,
        type: data.type || "",
        remark: data.remark.trim(),
        subject: data.subject.trim(),
        items,
      })
    ).then((res: any) => {
      if (res.payload?.data?.success) {
        clearAll();
      }
    });
  };

  const onSubmit: SubmitHandler<FormState> = (data) => {
    if (option === "file") {
      if (!uploadFileData) return showToast("Please upload a BOM file", "error");
      submitBom(data, {
        component: uploadFileData.map((item) => item.compKey),
        qty: uploadFileData.map((item) => item.quantity.toString()),
        reference: uploadFileData.map((item) => item.ref),
        remark: uploadFileData.map((item) => item.remarks),
      });
      return;
    }

    if (rowData.length === 0) return showToast("Add at least one material", "error");
    if (checkRequiredFields(rowData)) return;

    submitBom(data, {
      component: rowData.map((item) => item.component?.value || ""),
      qty: rowData.map((item) => item.qty.toString()),
      reference: rowData.map((item) => item.reference || ""),
      remark: rowData.map((item) => item.remark || ""),
      category: rowData.map((item) => item.category),
      status: rowData.map((item) => item.status),
    });
  };

  const handleMethodChange = (_: React.MouseEvent<HTMLElement>, value: Method | null) => {
    if (!value || value === option) return;
    if (hasItems) {
      setPendingMethod(value);
    } else {
      setOption(value);
    }
  };

  useEffect(() => {
    dispatch(getPertCodesync(null));
    dispatch(getSkuAsync(null));
  }, []);

  return (
    <>
      <ConfirmationModel
        open={alert}
        onClose={() => setAlert(false)}
        title="Reset BOM?"
        content="This will clear the form and all material lines. Continue?"
        onConfirm={() => {
          clearAll();
          setAlert(false);
        }}
        confirmText="Continue"
        cancelText="Cancel"
      />
      <ConfirmationModel
        open={!!pendingMethod}
        onClose={() => setPendingMethod(null)}
        title="Switch entry method?"
        content="Switching the entry method will clear the form and all material lines. Continue?"
        onConfirm={() => {
          clearAll();
          if (pendingMethod) setOption(pendingMethod);
          setPendingMethod(null);
        }}
        confirmText="Continue"
        cancelText="Cancel"
      />

      <div className="h-[calc(100vh-100px)] grid grid-cols-1 lg:grid-cols-[440px_1fr] bg-white overflow-y-auto lg:overflow-hidden">
        {/* Form panel */}
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col lg:h-full min-h-0 border-b lg:border-b-0 lg:border-r border-neutral-300">
          <div className="h-[64px] shrink-0 flex items-center gap-[12px] px-[20px] border-b border-neutral-200 bg-neutral-50">
            <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <AccountTreeIcon fontSize="small" />
            </div>
            <div>
              <Typography component="h1" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
                Create BOM
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                Bill of Materials · fields marked * are required
              </Typography>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-[20px] py-[20px] flex flex-col gap-[24px]">
            {/* Entry method */}
            <div className="flex flex-col gap-[12px]">
              <SectionLabel>Entry Method</SectionLabel>
              <ToggleButtonGroup value={option} exclusive onChange={handleMethodChange} fullWidth size="small" color="primary">
                <ToggleButton value="manual" sx={{ textTransform: "none", gap: "6px" }}>
                  <EditNoteIcon fontSize="small" /> Manual
                </ToggleButton>
                <ToggleButton value="file" sx={{ textTransform: "none", gap: "6px" }}>
                  <UploadFileIcon fontSize="small" /> File Upload
                </ToggleButton>
              </ToggleButtonGroup>
            </div>

            {/* BOM details */}
            <div className="flex flex-col gap-[16px]">
              <SectionLabel>BOM Details</SectionLabel>
              <TextField
                fullWidth
                required
                label="BOM Name"
                placeholder="Enter BOM name"
                error={!!errors.subject}
                helperText={errors.subject?.message}
                {...register("subject", { required: "BOM name is required", validate: notBlank })}
              />
              <Controller
                name="type"
                control={control}
                rules={{ required: "Product type is required" }}
                render={({ field }) => (
                  <FormControl fullWidth required error={!!errors.type}>
                    <InputLabel id="bom-product-type-label">Product Type</InputLabel>
                    <Select {...field} labelId="bom-product-type-label" label="Product Type">
                      <MenuItem value="SFG">Semi Finished Goods</MenuItem>
                      <MenuItem value="FG">Finished Goods</MenuItem>
                    </Select>
                    {errors.type && <FormHelperText>{errors.type.message}</FormHelperText>}
                  </FormControl>
                )}
              />
              <Controller
                name="sku"
                control={control}
                rules={{ required: "SKU is required" }}
                render={({ field }) => (
                  <SelectSku
                    varient="outlined"
                    size="medium"
                    label="SKU"
                    required
                    value={field.value}
                    onChange={(selectedOption) => field.onChange(selectedOption)}
                    error={!!errors.sku}
                    helperText={errors.sku?.message}
                  />
                )}
              />
              <TextField
                fullWidth
                multiline
                minRows={3}
                maxRows={6}
                label="Remark"
                placeholder="Optional notes about this BOM"
                inputProps={{ maxLength: REMARK_MAX }}
                helperText={
                  <span className="flex justify-end">
                    {remarkLength}/{REMARK_MAX}
                  </span>
                }
                {...register("remark")}
              />
            </div>

            {/* File upload */}
            {option === "file" && (
              <div className="flex flex-col gap-[12px]">
                <div className="flex items-center justify-between">
                  <SectionLabel>Upload File</SectionLabel>
                  <Button size="small" startIcon={<DownloadIcon fontSize="small" />} href={`${import.meta.env.VITE_REACT_APP_API_BASE_URL}/files/bomComponent.csv`} sx={{ textTransform: "none" }}>
                    Sample File
                  </Button>
                </div>
                <div className="flex gap-[8px] rounded-md border border-amber-200 bg-amber-50 px-[12px] py-[10px] text-[13px] text-amber-800">
                  <InfoOutlinedIcon fontSize="small" className="mt-[1px]" />
                  <span>Don't change the columns of the sample file, it can lead to errors.</span>
                </div>
                <FileUploader
                  loading={uploadFileLoading}
                  success={!!uploadFileData}
                  onFileChange={(file) => {
                    if (!file?.[0]) return;
                    const formData = new FormData();
                    formData.append("file", file[0]);
                    dispatch(uploadfile(formData));
                  }}
                />
              </div>
            )}
          </div>

          <div className="h-[60px] shrink-0 flex items-center justify-end gap-[10px] px-[20px] border-t border-neutral-200 bg-neutral-50">
            <Button
              type="button"
              disabled={createBomLoading || (!isDirty && !hasItems)}
              onClick={() => (hasItems ? setAlert(true) : reset())}
              startIcon={<RefreshIcon fontSize="small" />}
              variant="outlined"
              color="error"
            >
              Reset
            </Button>
            <LoadingButton loadingPosition="start" type="submit" variant="contained" loading={createBomLoading} startIcon={<SaveIcon fontSize="small" />}>
              Submit
            </LoadingButton>
          </div>
        </form>

        {/* Table panel */}
        <div className="flex flex-col h-[650px] lg:h-full min-h-0">
          <div className="h-[64px] shrink-0 flex items-center justify-between gap-[12px] px-[16px] border-b border-neutral-200 bg-neutral-50">
            <div className="flex items-baseline gap-[8px]">
              <Typography fontSize={16} fontWeight={600} className="text-slate-700">
                {option === "manual" ? "Material Details" : "Uploaded Materials"}
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                {itemCount} {itemCount === 1 ? "item" : "items"}
              </Typography>
            </div>
            {option === "manual" && (
              <Button variant="contained" size="small" startIcon={<Icons.add fontSize="small" />} onClick={addRow}>
                Add Material
              </Button>
            )}
          </div>
          <div className="flex-1 min-h-0">{option === "manual" ? <MasterBOMCraeteTable addRow={addRow} rowData={rowData} setRowdata={setRowData} /> : <MasterBomCraeteFileTable />}</div>
        </div>
      </div>
    </>
  );
};

export default MasterCraeteBOM;
