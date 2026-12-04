import React, { useEffect, useMemo, useRef, useState } from "react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import Slide from "@mui/material/Slide";
import { TransitionProps } from "@mui/material/transitions";
import { FormControl, FormHelperText, InputAdornment, InputLabel, MenuItem, Select, TextField, Tooltip } from "@mui/material";
import StorefrontIcon from "@mui/icons-material/Storefront";
import BadgeIcon from "@mui/icons-material/Badge";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import ApartmentIcon from "@mui/icons-material/Apartment";
import FactoryIcon from "@mui/icons-material/Factory";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import { AgGridReact } from "ag-grid-react";
import { Icons } from "@/components/icons";
import MasterVendorDetailTable from "@/table/master/MasterVendorDetailTable";
import FileUploader from "@/components/reusable/FileUploader";
import ConfirmationModel from "@/components/reusable/ConfirmationModel";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { createVendor, getVendor, uploadFile } from "@/features/master/vendor/vedorSlice";
import { LoadingButton } from "@mui/lab";
import { showToast } from "@/utils/toasterContext";
import { Controller, useForm } from "react-hook-form";
import { Branch, VendorCreatePayload, VendorData } from "@/features/master/vendor/vendorType";
import SelectState, { StateData } from "@/components/reusable/SelectState";
import { LocalizationProvider } from "@mui/x-date-pickers/LocalizationProvider/LocalizationProvider";
import { DatePicker } from "@mui/x-date-pickers/DatePicker";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs/AdapterDayjs";
import dayjs, { Dayjs } from "dayjs";

const Transition = React.forwardRef(function Transition(
  props: TransitionProps & {
    children: React.ReactElement<unknown>;
  },
  ref: React.Ref<unknown>
) {
  return <Slide direction="up" ref={ref} {...props} />;
});

type FormDataType = {
  name: string;
  email: string;
  mobile: string;
  fax: string;
  pan: string;
  cin: string;
  gst: string;
  paymenttermsdays: string;
  einvoiceapplicability: "Y" | "N";
  branch: string;
  state: StateData | null;
  city: string;
  address: string;
  pincode: string;
  msme_status: "Y" | "N";
  msme_year: string;
  msme_id: string;
  msme_type: string;
  msme_activity: string;
  dateOfApplicability: Dayjs | null;
};

const defaultValues: FormDataType = {
  name: "",
  email: "",
  mobile: "",
  fax: "",
  pan: "",
  cin: "",
  gst: "",
  paymenttermsdays: "",
  einvoiceapplicability: "N",
  branch: "",
  state: null,
  city: "",
  address: "",
  pincode: "",
  msme_status: "N",
  msme_year: "",
  msme_id: "",
  msme_type: "",
  msme_activity: "",
  dateOfApplicability: null,
};

const notBlank = (v: string) => (v ?? "").trim().length > 0 || "Cannot be empty";
const digitsOnly = (v: string) => v.replace(/\D/g, "");
const upper = (v: string) => v.toUpperCase().replace(/\s/g, "");

const Section: React.FC<{ icon: React.ReactNode; title: string; description?: string; children: React.ReactNode }> = ({ icon, title, description, children }) => (
  <section className="rounded-lg border border-neutral-200 bg-white">
    <div className="flex items-center gap-[12px] px-[20px] py-[14px] border-b border-neutral-200">
      <div className="h-[32px] w-[32px] rounded-md bg-cyan-50 text-cyan-700 flex items-center justify-center">{icon}</div>
      <div>
        <Typography fontSize={15} fontWeight={600} className="text-slate-700 leading-tight">
          {title}
        </Typography>
        {description && (
          <Typography fontSize={12} className="text-slate-500">
            {description}
          </Typography>
        )}
      </div>
    </div>
    <div className="p-[20px]">{children}</div>
  </section>
);

const endIcon = (icon: React.ReactNode) => ({ input: { endAdornment: <InputAdornment position="end">{icon}</InputAdornment> } });

const MasterAddVender: React.FC = () => {
  const dispatch = useAppDispatch();
  const { uploadfileloading, createVendorLoading, vendor, getvendorLoading } = useAppSelector((state) => state.vendor);
  const gridRef = useRef<AgGridReact<any>>(null);
  const [open, setOpen] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [search, setSearch] = useState("");
  const [file, setFile] = useState<File[] | null>(null);
  const [files, setFiles] = useState<{ name: string; url: string }[]>([]);
  const [filename, setFilename] = useState<string>("");
  const [uploaderKey, setUploaderKey] = useState(0);

  const {
    register,
    handleSubmit,
    control,
    reset,
    watch,
    setValue,
    formState: { errors, isDirty },
  } = useForm<FormDataType>({ mode: "onTouched", defaultValues });

  const isMsme = watch("msme_status") === "Y";

  const counts = useMemo(() => {
    const list = vendor ?? [];
    const active = list.filter((v: any) => v?.vendor_status === "A").length;
    return { total: list.length, active, inactive: list.length - active };
  }, [vendor]);

  useEffect(() => {
    dispatch(getVendor());
  }, []);

  const clearForm = () => {
    reset(defaultValues);
    setFiles([]);
    setFile(null);
    setFilename("");
    setUploaderKey((k) => k + 1);
  };

  const requestClose = () => {
    if (isDirty || files.length > 0) setConfirmClose(true);
    else setOpen(false);
  };

  const onUpload = () => {
    if (!filename.trim()) return showToast("Enter a document name", "error");
    if (!file?.length) return showToast("Select a file to upload", "error");
    const formdata = new FormData();
    formdata.append("file", file[0]);
    dispatch(uploadFile(formdata)).then((res: any) => {
      if (res.payload?.data?.success) {
        setFiles((prev) => [...prev, { name: filename.trim(), url: res.payload.data.data.name }]);
        setFile(null);
        setFilename("");
        setUploaderKey((k) => k + 1);
      }
    });
  };

  const onSubmit = (data: FormDataType) => {
    const vendorData: VendorData = {
      vendorname: data.name.trim(),
      email: data.email.trim(),
      panno: data.pan,
      eInvoice: data.einvoiceapplicability,
      term_days: data.paymenttermsdays,
      cinno: data.cin,
      gstin: data.gst,
      mobile: data.mobile,
      state: data.state?.Code || "",
      city: data.city.trim(),
      address: data.address.trim(),
      pincode: data.pincode,
      files: files.map((f) => f.url),
      documentName: files.map((f) => f.name),
      msme_status: data.msme_status,
      msme_year: isMsme ? data.msme_year : "",
      msme_id: isMsme ? data.msme_id.trim() : "",
      msme_type: isMsme ? data.msme_type : "",
      msme_activity: isMsme ? data.msme_activity : "",
      dateOfApplicability: dayjs(data.dateOfApplicability).format("DD-MM-YYYY"),
    };
    const branch: Branch = {
      branch: data.branch.trim(),
      state: data.state?.Code || "",
      city: data.city.trim(),
      address: data.address.trim(),
      pincode: data.pincode,
      mobile: data.mobile,
      gstin: data.gst,
    };
    const payload: VendorCreatePayload = { vendor: vendorData, branch };
    dispatch(createVendor(payload)).then((res: any) => {
      if (res.payload?.data?.success) {
        clearForm();
        setOpen(false);
        dispatch(getVendor());
      }
    });
  };

  const onInvalid = () => showToast("Please fix the highlighted fields", "error");

  const onExport = () => gridRef.current?.api.exportDataAsCsv({ fileName: "Vendors.csv", columnKeys: ["vendor_name", "vendor_code", "vendor_status", "vendor_pan", "vendor_gst"] });

  return (
    <>
      <ConfirmationModel
        open={confirmClose}
        onClose={() => setConfirmClose(false)}
        title="Discard changes?"
        content="You have unsaved vendor details. Closing will discard them."
        onConfirm={() => {
          clearForm();
          setConfirmClose(false);
          setOpen(false);
        }}
        confirmText="Discard"
        cancelText="Keep editing"
      />

      {/* Add vendor dialog */}
      <Dialog fullScreen open={open} onClose={requestClose} TransitionComponent={Transition}>
        <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="h-full flex flex-col bg-neutral-50">
          <div className="h-[64px] shrink-0 flex items-center gap-[12px] px-[20px] border-b border-neutral-200 bg-white">
            <Tooltip title="Close">
              <IconButton edge="start" onClick={requestClose} aria-label="close">
                <CloseIcon />
              </IconButton>
            </Tooltip>
            <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <StorefrontIcon fontSize="small" />
            </div>
            <div className="flex-1">
              <Typography component="h2" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
                Add Vendor
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                Fields marked * are required
              </Typography>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="max-w-[1100px] mx-auto px-[16px] md:px-[24px] py-[24px] flex flex-col gap-[20px]">
              {/* Vendor details */}
              <Section icon={<BadgeIcon fontSize="small" />} title="Vendor Details" description="Basic identity and contact information">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[20px]">
                  <TextField
                    className="md:col-span-2 xl:col-span-3"
                    required
                    autoFocus
                    fullWidth
                    label="Vendor Name"
                    error={!!errors.name}
                    helperText={errors.name?.message}
                    slotProps={endIcon(<Icons.user />)}
                    {...register("name", { required: "Vendor name is required", validate: notBlank })}
                  />
                  <TextField
                    required
                    fullWidth
                    type="email"
                    label="Email"
                    placeholder="name@company.com"
                    error={!!errors.email}
                    helperText={errors.email?.message}
                    slotProps={endIcon(<Icons.email />)}
                    {...register("email", {
                      required: "Email is required",
                      pattern: { value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i, message: "Invalid email address" },
                    })}
                  />
                  <Controller
                    name="mobile"
                    control={control}
                    rules={{ required: "Mobile number is required", pattern: { value: /^[0-9]{10}$/, message: "Enter a 10-digit mobile number" } }}
                    render={({ field }) => (
                      <TextField
                        required
                        fullWidth
                        label="Mobile Number"
                        placeholder="10-digit number"
                        value={field.value}
                        onBlur={field.onBlur}
                        onChange={(e) => field.onChange(digitsOnly(e.target.value))}
                        error={!!errors.mobile}
                        helperText={errors.mobile?.message}
                        slotProps={{ ...endIcon(<Icons.call />), htmlInput: { maxLength: 10, inputMode: "numeric" } }}
                      />
                    )}
                  />
                  <TextField fullWidth label="Fax Number" slotProps={endIcon(<Icons.fax />)} {...register("fax")} />
                  <Controller
                    name="pan"
                    control={control}
                    rules={{ required: "PAN is required", pattern: { value: /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, message: "Invalid PAN (e.g. ABCDE1234F)" } }}
                    render={({ field }) => (
                      <TextField
                        required
                        fullWidth
                        label="PAN Number"
                        placeholder="ABCDE1234F"
                        value={field.value}
                        onBlur={field.onBlur}
                        onChange={(e) => field.onChange(upper(e.target.value))}
                        error={!!errors.pan}
                        helperText={errors.pan?.message}
                        slotProps={{ ...endIcon(<Icons.idCard />), htmlInput: { maxLength: 10 } }}
                      />
                    )}
                  />
                  <Controller
                    name="cin"
                    control={control}
                    rules={{ pattern: { value: /^[UL]{1}[0-9]{5}[A-Z]{2}[0-9]{4}[A-Z]{3}[0-9]{6}$/, message: "Invalid CIN" } }}
                    render={({ field }) => (
                      <TextField
                        fullWidth
                        label="CIN Number"
                        placeholder="Optional"
                        value={field.value}
                        onBlur={field.onBlur}
                        onChange={(e) => field.onChange(upper(e.target.value))}
                        error={!!errors.cin}
                        helperText={errors.cin?.message}
                        slotProps={{ ...endIcon(<Icons.tag />), htmlInput: { maxLength: 21 } }}
                      />
                    )}
                  />
                  <TextField
                    required
                    fullWidth
                    type="number"
                    label="Payment Terms (days)"
                    error={!!errors.paymenttermsdays}
                    helperText={errors.paymenttermsdays?.message}
                    slotProps={{ ...endIcon(<Icons.date />), htmlInput: { min: 0 } }}
                    {...register("paymenttermsdays", { required: "Payment terms are required", min: { value: 0, message: "Cannot be negative" } })}
                  />
                  <Controller
                    name="dateOfApplicability"
                    control={control}
                    rules={{ required: "Date of applicability is required" }}
                    render={({ field }) => (
                      <LocalizationProvider dateAdapter={AdapterDayjs}>
                        <DatePicker
                          format="DD-MM-YYYY"
                          maxDate={dayjs()}
                          label="Date of Applicability *"
                          value={field.value}
                          onChange={(value) => field.onChange(value)}
                          slotProps={{
                            textField: { fullWidth: true, onBlur: field.onBlur, error: !!errors.dateOfApplicability, helperText: errors.dateOfApplicability?.message },
                          }}
                        />
                      </LocalizationProvider>
                    )}
                  />
                </div>
              </Section>

              {/* MSME */}
              <Section icon={<FactoryIcon fontSize="small" />} title="MSME Details" description="Registration under Micro, Small & Medium Enterprises">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[20px]">
                  <Controller
                    name="msme_status"
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel id="msme-status-label">MSME Registered</InputLabel>
                        <Select
                          {...field}
                          labelId="msme-status-label"
                          label="MSME Registered"
                          onChange={(e) => {
                            field.onChange(e.target.value);
                            if (e.target.value === "N") {
                              setValue("msme_year", "");
                              setValue("msme_id", "");
                              setValue("msme_type", "");
                              setValue("msme_activity", "");
                            }
                          }}
                        >
                          <MenuItem value="Y">Yes</MenuItem>
                          <MenuItem value="N">No</MenuItem>
                        </Select>
                      </FormControl>
                    )}
                  />
                  {isMsme && (
                    <>
                      <TextField
                        required
                        fullWidth
                        label="MSME / Udyam ID"
                        error={!!errors.msme_id}
                        helperText={errors.msme_id?.message}
                        slotProps={endIcon(<Icons.tag />)}
                        {...register("msme_id", { validate: (v) => !isMsme || notBlank(v) })}
                      />
                      <Controller
                        name="msme_year"
                        control={control}
                        rules={{ validate: (v) => !isMsme || !!v || "Select MSME year" }}
                        render={({ field }) => (
                          <FormControl fullWidth required error={!!errors.msme_year}>
                            <InputLabel id="msme-year-label">MSME Year</InputLabel>
                            <Select {...field} labelId="msme-year-label" label="MSME Year">
                              <MenuItem value="2023-2024">2023-2024</MenuItem>
                              <MenuItem value="2024-2025">2024-2025</MenuItem>
                            </Select>
                            {errors.msme_year && <FormHelperText>{errors.msme_year.message}</FormHelperText>}
                          </FormControl>
                        )}
                      />
                      <Controller
                        name="msme_type"
                        control={control}
                        rules={{ validate: (v) => !isMsme || !!v || "Select MSME type" }}
                        render={({ field }) => (
                          <FormControl fullWidth required error={!!errors.msme_type}>
                            <InputLabel id="msme-type-label">MSME Type</InputLabel>
                            <Select {...field} labelId="msme-type-label" label="MSME Type">
                              <MenuItem value="micro">Micro</MenuItem>
                              <MenuItem value="small">Small</MenuItem>
                              <MenuItem value="medium">Medium</MenuItem>
                            </Select>
                            {errors.msme_type && <FormHelperText>{errors.msme_type.message}</FormHelperText>}
                          </FormControl>
                        )}
                      />
                      <Controller
                        name="msme_activity"
                        control={control}
                        rules={{ validate: (v) => !isMsme || !!v || "Select MSME activity" }}
                        render={({ field }) => (
                          <FormControl fullWidth required error={!!errors.msme_activity}>
                            <InputLabel id="msme-activity-label">MSME Activity</InputLabel>
                            <Select {...field} labelId="msme-activity-label" label="MSME Activity">
                              <MenuItem value="trediing">Trading</MenuItem>
                              <MenuItem value="manufacturing">Manufacturing</MenuItem>
                              <MenuItem value="service">Service</MenuItem>
                            </Select>
                            {errors.msme_activity && <FormHelperText>{errors.msme_activity.message}</FormHelperText>}
                          </FormControl>
                        )}
                      />
                    </>
                  )}
                </div>
              </Section>

              {/* GST */}
              <Section icon={<ReceiptLongIcon fontSize="small" />} title="GST Details">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[20px]">
                  <Controller
                    name="gst"
                    control={control}
                    rules={{
                      required: "GST number is required",
                      pattern: { value: /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, message: "Invalid GSTIN (e.g. 07ABCDE1234F1Z5)" },
                    }}
                    render={({ field }) => (
                      <TextField
                        required
                        fullWidth
                        label="GST Number"
                        placeholder="07ABCDE1234F1Z5"
                        value={field.value}
                        onBlur={field.onBlur}
                        onChange={(e) => field.onChange(upper(e.target.value))}
                        error={!!errors.gst}
                        helperText={errors.gst?.message}
                        slotProps={{ ...endIcon(<Icons.qrcode />), htmlInput: { maxLength: 15 } }}
                      />
                    )}
                  />
                  <Controller
                    name="einvoiceapplicability"
                    control={control}
                    render={({ field }) => (
                      <FormControl fullWidth>
                        <InputLabel id="einvoice-label">E-Invoice Applicable</InputLabel>
                        <Select {...field} labelId="einvoice-label" label="E-Invoice Applicable">
                          <MenuItem value="Y">Yes</MenuItem>
                          <MenuItem value="N">No</MenuItem>
                        </Select>
                      </FormControl>
                    )}
                  />
                </div>
              </Section>

              {/* Branch */}
              <Section icon={<ApartmentIcon fontSize="small" />} title="Branch Details" description="Primary branch / billing address">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[20px]">
                  <TextField
                    required
                    fullWidth
                    label="Branch Name"
                    error={!!errors.branch}
                    helperText={errors.branch?.message}
                    slotProps={endIcon(<Icons.branch />)}
                    {...register("branch", { required: "Branch name is required", validate: notBlank })}
                  />
                  <Controller
                    name="state"
                    control={control}
                    rules={{ required: "State is required" }}
                    render={({ field }) => <SelectState required varient="outlined" label="State" error={!!errors.state} helperText={errors.state?.message} onChange={field.onChange} value={field.value} />}
                  />
                  <TextField
                    required
                    fullWidth
                    label="City"
                    error={!!errors.city}
                    helperText={errors.city?.message}
                    slotProps={endIcon(<Icons.city />)}
                    {...register("city", { required: "City is required", validate: notBlank })}
                  />
                  <TextField
                    className="md:col-span-2"
                    required
                    fullWidth
                    multiline
                    minRows={3}
                    maxRows={6}
                    label="Complete Address"
                    placeholder="Use a line break for the next line"
                    error={!!errors.address}
                    helperText={errors.address?.message}
                    {...register("address", { required: "Address is required", validate: notBlank })}
                  />
                  <Controller
                    name="pincode"
                    control={control}
                    rules={{ required: "Pin code is required", pattern: { value: /^[1-9][0-9]{5}$/, message: "Enter a valid 6-digit pin code" } }}
                    render={({ field }) => (
                      <TextField
                        required
                        fullWidth
                        label="Pin Code"
                        value={field.value}
                        onBlur={field.onBlur}
                        onChange={(e) => field.onChange(digitsOnly(e.target.value))}
                        error={!!errors.pincode}
                        helperText={errors.pincode?.message}
                        slotProps={{ ...endIcon(<Icons.tag />), htmlInput: { maxLength: 6, inputMode: "numeric" } }}
                      />
                    )}
                  />
                </div>
              </Section>

              {/* Documents */}
              <Section icon={<AttachFileIcon fontSize="small" />} title="Documents" description="Optional — attach supporting documents (GST certificate, PAN, cancelled cheque, etc.)">
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-[24px]">
                  <div className="flex flex-col gap-[16px]">
                    <TextField fullWidth value={filename} label="Document Name" placeholder="e.g. GST Certificate" onChange={(e) => setFilename(e.target.value)} slotProps={endIcon(<Icons.attachment />)} />
                    <FileUploader key={uploaderKey} value={file} onFileChange={setFile} />
                    <LoadingButton loadingPosition="start" loading={uploadfileloading} onClick={onUpload} startIcon={<Icons.uploadfile />} variant="outlined" className="self-start" disabled={!file?.length || !filename.trim()}>
                      Upload Document
                    </LoadingButton>
                  </div>
                  <div className="flex flex-col gap-[8px]">
                    <Typography fontSize={12} fontWeight={600} className="uppercase tracking-wide text-slate-500">
                      Attached ({files.length})
                    </Typography>
                    {files.length === 0 ? (
                      <div className="flex-1 min-h-[120px] rounded-md border border-dashed border-neutral-300 flex items-center justify-center text-[13px] text-slate-400">No documents attached yet</div>
                    ) : (
                      <ul className="flex flex-col gap-[8px]">
                        {files.map((f, index) => (
                          <li key={`${f.url}-${index}`} className="flex items-center gap-[12px] rounded-md border border-neutral-200 px-[12px] py-[8px]">
                            <InsertDriveFileOutlinedIcon fontSize="small" className="text-cyan-700" />
                            <div className="min-w-0 flex-1">
                              <p className="text-[14px] font-[500] text-slate-700 truncate">{f.name}</p>
                              <p className="text-[12px] text-slate-500 truncate">{f.url}</p>
                            </div>
                            <Tooltip title="Remove">
                              <IconButton size="small" color="error" onClick={() => setFiles((prev) => prev.filter((_, i) => i !== index))}>
                                <DeleteOutlineIcon fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              </Section>
            </div>
          </div>

          <div className="h-[64px] shrink-0 flex items-center justify-end gap-[10px] px-[20px] border-t border-neutral-200 bg-white">
            <Button type="button" variant="outlined" color="error" startIcon={<RefreshIcon fontSize="small" />} onClick={clearForm} disabled={createVendorLoading || (!isDirty && files.length === 0)}>
              Reset
            </Button>
            <Button type="button" variant="text" color="inherit" onClick={requestClose} disabled={createVendorLoading}>
              Cancel
            </Button>
            <LoadingButton loadingPosition="start" loading={createVendorLoading} type="submit" startIcon={<Icons.save />} variant="contained">
              Save Vendor
            </LoadingButton>
          </div>
        </form>
      </Dialog>

      {/* Vendor list */}
      <div className="h-[calc(100vh-100px)] flex flex-col bg-white">
        <div className="h-[64px] shrink-0 flex items-center justify-between gap-[12px] px-[20px] border-b border-neutral-200 bg-neutral-50">
          <div className="flex items-center gap-[12px]">
            <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <StorefrontIcon fontSize="small" />
            </div>
            <div>
              <Typography component="h1" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
                Vendors / Suppliers
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                {counts.total} records · {counts.active} active · {counts.inactive} inactive
              </Typography>
            </div>
          </div>
          <Button variant="contained" size="small" startIcon={<Icons.add fontSize="small" />} onClick={() => setOpen(true)}>
            Add Vendor
          </Button>
        </div>

        <div className="min-h-[56px] shrink-0 flex flex-wrap items-center justify-end gap-[8px] px-[16px] py-[8px] border-b border-neutral-200">
          <TextField
            size="small"
            placeholder="Search name, code, PAN, GST..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ width: 300, background: "white" }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              },
            }}
          />
          <Tooltip title="Refresh">
            <span>
              <IconButton onClick={() => dispatch(getVendor())} disabled={getvendorLoading}>
                <RefreshIcon />
              </IconButton>
            </span>
          </Tooltip>
          <Button variant="outlined" size="small" startIcon={<Icons.download fontSize="small" />} disabled={!counts.total} onClick={onExport}>
            Export
          </Button>
        </div>

        <div className="flex-1 min-h-0">
          <MasterVendorDetailTable gridRef={gridRef} searchText={search} className="h-full" />
        </div>
      </div>
    </>
  );
};

export default MasterAddVender;
