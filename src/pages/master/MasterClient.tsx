import React, { useEffect, useRef, useState } from "react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import IconButton from "@mui/material/IconButton";
import Typography from "@mui/material/Typography";
import CloseIcon from "@mui/icons-material/Close";
import Slide from "@mui/material/Slide";
import { TransitionProps } from "@mui/material/transitions";
import { FormControlLabel, InputAdornment, MenuItem, Switch, TextField, Tooltip } from "@mui/material";
import GroupsIcon from "@mui/icons-material/Groups";
import BadgeIcon from "@mui/icons-material/Badge";
import ReceiptLongIcon from "@mui/icons-material/ReceiptLong";
import ReceiptIcon from "@mui/icons-material/Receipt";
import LocalShippingIcon from "@mui/icons-material/LocalShipping";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import RefreshIcon from "@mui/icons-material/Refresh";
import SearchIcon from "@mui/icons-material/Search";
import { AgGridReact } from "ag-grid-react";
import { Icons } from "@/components/icons";
import ConfirmationModel from "@/components/reusable/ConfirmationModel";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { LoadingButton } from "@mui/lab";
import { Controller, useForm } from "react-hook-form";
import SelectState, { StateData } from "@/components/reusable/SelectState";
import MasterClientDetailTable from "@/table/master/MasterClientDetailTable";
import SelectCountry, { CountryData } from "@/components/reusable/SelectCountry";
import { CLIENT_FOR_OPTIONS, ClientFor, CraeteClientPayload } from "@/features/master/client/clientType";
import { createClient, getClient } from "@/features/master/client/clientSlice";
import { showToast } from "@/utils/toasterContext";

const Transition = React.forwardRef(function Transition(
  props: TransitionProps & {
    children: React.ReactElement<unknown>;
  },
  ref: React.Ref<unknown>
) {
  return <Slide direction="up" ref={ref} {...props} />;
});

type FormData2Type = {
  clientName: string;
  clientFor: ClientFor | "";
  salesPersonName: string;
  gstNumber: string;
  panNumber: string;
  email: string;
  phoneNumber: string;
  mobileNumber: string;
  website: string;
  state: StateData | null;
  country: CountryData | null;
  city: string;
  address: string;
  pincode: string;
  billToLabel: string;
  billToCountry: CountryData | null;
  billToState: StateData | null;
  billToPincode: string;
  billToPhone: string;
  billToGst: string;
  billToAddresLine1: string;
  billToAddresLine2: string;
  shipToLabel: string;
  shipToCompany: string;
  shipToCountry: CountryData | null;
  shipToState: StateData | null;
  shipToPincode: string;
  shipToGst: string;
  shipToPan: string;
  shipToAddress1: string;
  shipToAddress2: string;
  shipToCity: string;
};

const defaultValues: FormData2Type = {
  clientName: "",
  clientFor: "",
  salesPersonName: "",
  gstNumber: "",
  panNumber: "",
  email: "",
  phoneNumber: "",
  mobileNumber: "",
  website: "",
  state: null,
  city: "",
  address: "",
  pincode: "",
  country: null,
  billToLabel: "",
  billToCountry: null,
  billToState: null,
  billToPincode: "",
  billToPhone: "",
  billToGst: "",
  billToAddresLine1: "",
  billToAddresLine2: "",
  shipToLabel: "",
  shipToCompany: "",
  shipToCountry: null,
  shipToState: null,
  shipToPincode: "",
  shipToGst: "",
  shipToPan: "",
  shipToCity: "",
  shipToAddress1: "",
  shipToAddress2: "",
};

const SHIPPING_FIELDS = ["shipToLabel", "shipToCompany", "shipToCountry", "shipToState", "shipToPincode", "shipToGst", "shipToPan", "shipToCity", "shipToAddress1", "shipToAddress2"] as const;

const EMAIL_RE = /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const PAN_RE = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/;
const GST_RE = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PHONE_RE = /^[0-9]{10,12}$/;
const PIN_RE = /^[1-9][0-9]{5}$/;

const notBlank = (v: string) => (v ?? "").trim().length > 0 || "Cannot be empty";
const digitsOnly = (v: string) => v.replace(/\D/g, "");
const upper = (v: string) => v.toUpperCase().replace(/\s/g, "");
const endIcon = (icon: React.ReactNode) => ({ input: { endAdornment: <InputAdornment position="end">{icon}</InputAdornment> } });

const Section: React.FC<{ icon: React.ReactNode; title: string; description?: string; action?: React.ReactNode; children: React.ReactNode }> = ({ icon, title, description, action, children }) => (
  <section className="rounded-lg border border-neutral-200 bg-white">
    <div className="flex flex-wrap items-center gap-[12px] px-[20px] py-[14px] border-b border-neutral-200">
      <div className="h-[32px] w-[32px] rounded-md bg-cyan-50 text-cyan-700 flex items-center justify-center">{icon}</div>
      <div className="flex-1 min-w-[160px]">
        <Typography fontSize={15} fontWeight={600} className="text-slate-700 leading-tight">
          {title}
        </Typography>
        {description && (
          <Typography fontSize={12} className="text-slate-500">
            {description}
          </Typography>
        )}
      </div>
      {action}
    </div>
    <div className="p-[20px]">{children}</div>
  </section>
);

const MasterClient: React.FC = () => {
  const dispatch = useAppDispatch();
  const { createClientLoading, clientdata, getClientLoading } = useAppSelector((state) => state.client);
  const gridRef = useRef<AgGridReact<any>>(null);
  const [open, setOpen] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [sameAsBilling, setSameAsBilling] = useState(false);
  const [search, setSearch] = useState("");

  const {
    register,
    handleSubmit,
    control,
    reset,
    setValue,
    getValues,
    watch,
    formState: { errors, isDirty, isSubmitted },
  } = useForm<FormData2Type>({ mode: "onTouched", defaultValues });

  // Fields that feed the shipping address while "same as billing" is on
  const syncSource = watch(["billToLabel", "billToCountry", "billToState", "billToPincode", "billToGst", "billToAddresLine1", "billToAddresLine2", "clientName", "panNumber", "city"]);
  const syncKey = JSON.stringify(syncSource);

  useEffect(() => {
    dispatch(getClient());
  }, []);

  useEffect(() => {
    if (!sameAsBilling) return;
    const v = getValues();
    const opts = { shouldValidate: isSubmitted, shouldDirty: true };
    setValue("shipToLabel", v.billToLabel, opts);
    setValue("shipToCompany", v.clientName, opts);
    setValue("shipToCountry", v.billToCountry, opts);
    setValue("shipToState", v.billToState, opts);
    setValue("shipToPincode", v.billToPincode, opts);
    setValue("shipToGst", v.billToGst, opts);
    setValue("shipToPan", v.panNumber, opts);
    setValue("shipToCity", v.city, opts);
    setValue("shipToAddress1", v.billToAddresLine1, opts);
    setValue("shipToAddress2", v.billToAddresLine2, opts);
  }, [sameAsBilling, syncKey]);

  const toggleSameAsBilling = (checked: boolean) => {
    setSameAsBilling(checked);
    if (!checked) SHIPPING_FIELDS.forEach((f) => setValue(f, defaultValues[f] as any));
  };

  const copyClientToBilling = () => {
    const v = getValues();
    const opts = { shouldValidate: true, shouldDirty: true };
    setValue("billToLabel", v.billToLabel || "Head Office", opts);
    setValue("billToCountry", v.country, opts);
    setValue("billToState", v.state, opts);
    setValue("billToPhone", v.phoneNumber, opts);
    setValue("billToGst", v.gstNumber, opts);
    setValue("billToAddresLine1", v.address, opts);
    showToast("Client details copied to billing address", "success");
  };

  const clearForm = () => {
    reset(defaultValues);
    setSameAsBilling(false);
  };

  const requestClose = () => {
    if (isDirty) setConfirmClose(true);
    else setOpen(false);
  };

  const onSubmit = (data: FormData2Type) => {
    const t = (s: string) => (s ?? "").trim();
    const payload: CraeteClientPayload = {
      name: t(data.clientName),
      for: data.clientFor as ClientFor, 
      gst: data.gstNumber,
      country: data.country?.code.toString() || "",
      state: data.state?.Code || "",
      city: t(data.city),
      address: t(data.address),
      panno: data.panNumber,
      phone: data.phoneNumber,
      email: t(data.email),
      website: t(data.website),
      salesperson: t(data.salesPersonName),
      addressDetails: {
        billToLabel: t(data.billToLabel),
        billToCountry: data.billToCountry?.code.toString() || "",
        billToState: data.billToState?.Code || "",
        billToPincode: data.billToPincode,
        billToPhone: data.billToPhone,
        billToGst: data.billToGst,
        billToAddresLine1: t(data.billToAddresLine1),
        billToAddresLine2: t(data.billToAddresLine2),
        shipToLabel: t(data.shipToLabel),
        shipToCompany: t(data.shipToCompany),
        shipToCountry: data.shipToCountry?.code.toString() || "",
        shipToState: data.shipToState?.Code || "",
        shipToPincode: data.shipToPincode,
        shipToGst: data.shipToGst,
        shipToPan: data.shipToPan,
        shipToCity: t(data.shipToCity),
        shipToAddress1: t(data.shipToAddress1),
        shipToAddress2: t(data.shipToAddress2),
      },
    };
    dispatch(createClient(payload)).then((res: any) => {
      if (res.payload?.data?.success) {
        clearForm();
        setOpen(false);
        dispatch(getClient());
      }
    });
  };

  const onInvalid = () => showToast("Please fix the highlighted fields", "error");

  const onExport = () => gridRef.current?.api.exportDataAsCsv({ fileName: "Clients.csv", columnKeys: ["c_id", "name", "gst", "mobile", "email", "city"] });

  const totalClients = clientdata?.length ?? 0;
  const shipLocked = sameAsBilling;
  const lockedInput = shipLocked ? { readOnly: true } : {};
  const lockedSx = shipLocked ? { "& .MuiInputBase-root": { backgroundColor: "#f8fafc" } } : undefined;

  // Reusable formatted text fields
  const upperField = (name: "gstNumber" | "panNumber" | "billToGst" | "shipToGst" | "shipToPan", label: string, re: RegExp, example: string, required: boolean, locked = false) => (
    <Controller
      name={name}
      control={control}
      rules={{ ...(required ? { required: `${label} is required` } : {}), pattern: { value: re, message: `Invalid ${label} (e.g. ${example})` } }}
      render={({ field }) => (
        <TextField
          required={required}
          fullWidth
          label={label}
          placeholder={example}
          value={field.value}
          onBlur={field.onBlur}
          onChange={(e) => field.onChange(upper(e.target.value))}
          error={!!errors[name]}
          helperText={errors[name]?.message}
          sx={locked ? lockedSx : undefined}
          slotProps={{ ...endIcon(name.toLowerCase().includes("pan") ? <Icons.idcard2 size={22} /> : <Icons.tax size={22} />), htmlInput: { maxLength: re === PAN_RE ? 10 : 15, ...(locked ? lockedInput : {}) } }}
        />
      )}
    />
  );

  const digitField = (name: "phoneNumber" | "billToPhone" | "billToPincode" | "shipToPincode", label: string, re: RegExp, message: string, maxLength: number, icon: React.ReactNode, locked = false) => (
    <Controller
      name={name}
      control={control}
      rules={{ required: `${label} is required`, pattern: { value: re, message } }}
      render={({ field }) => (
        <TextField
          required
          fullWidth
          label={label}
          value={field.value}
          onBlur={field.onBlur}
          onChange={(e) => field.onChange(digitsOnly(e.target.value))}
          error={!!errors[name]}
          helperText={errors[name]?.message}
          sx={locked ? lockedSx : undefined}
          slotProps={{ ...endIcon(icon), htmlInput: { maxLength, inputMode: "numeric", ...(locked ? lockedInput : {}) } }}
        />
      )}
    />
  );

  return (
    <>
      <ConfirmationModel
        open={confirmClose}
        onClose={() => setConfirmClose(false)}
        title="Discard changes?"
        content="You have unsaved client details. Closing will discard them."
        onConfirm={() => {
          clearForm();
          setConfirmClose(false);
          setOpen(false);
        }}
        confirmText="Discard"
        cancelText="Keep editing"
      />

      {/* Add client dialog */}
      <Dialog fullScreen open={open} onClose={requestClose} TransitionComponent={Transition}>
        <form onSubmit={handleSubmit(onSubmit, onInvalid)} noValidate className="h-full flex flex-col bg-neutral-50">
          <div className="h-[64px] shrink-0 flex items-center gap-[12px] px-[20px] border-b border-neutral-200 bg-white">
            <Tooltip title="Close">
              <IconButton edge="start" onClick={requestClose} aria-label="close">
                <CloseIcon />
              </IconButton>
            </Tooltip>
            <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <GroupsIcon fontSize="small" />
            </div>
            <div className="flex-1">
              <Typography component="h2" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
                Add Client
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                Fields marked * are required
              </Typography>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            <div className="max-w-[1100px] mx-auto px-[16px] md:px-[24px] py-[24px] flex flex-col gap-[20px]">
              {/* Client details */}
              <Section icon={<BadgeIcon fontSize="small" />} title="Client Details" description="Basic identity, contact and registered address">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[20px]">
                  <TextField
                    className="md:col-span-2"
                    required
                    autoFocus
                    fullWidth
                    label="Client Name"
                    error={!!errors.clientName}
                    helperText={errors.clientName?.message}
                    slotProps={endIcon(<Icons.user />)}
                    {...register("clientName", { required: "Client name is required", validate: notBlank })}
                  />
                  <TextField fullWidth label="Sales Person" slotProps={endIcon(<Icons.user />)} {...register("salesPersonName")} />
                  <TextField
                    fullWidth
                    type="email"
                    label="Email"
                    placeholder="name@company.com"
                    error={!!errors.email}
                    helperText={errors.email?.message}
                    slotProps={endIcon(<Icons.email />)}
                    {...register("email", { pattern: { value: EMAIL_RE, message: "Invalid email address" } })}
                  />
                  {digitField("phoneNumber", "Phone No.", PHONE_RE, "Enter 10–12 digits", 12, <Icons.call />)}
                  <TextField fullWidth label="Website" placeholder="https://" slotProps={endIcon(<Icons.website size={22} />)} {...register("website")} />
                  <Controller
                    name="country"
                    control={control}
                    rules={{ required: "Country is required" }}
                    render={({ field }) => <SelectCountry required label="Country" varient="outlined" error={!!errors.country} helperText={errors.country?.message} onChange={field.onChange} value={field.value} />}
                  />
                  <Controller
                    name="state"
                    control={control}
                    rules={{ required: "State is required" }}
                    render={({ field }) => <SelectState required label="State" varient="outlined" error={!!errors.state} helperText={errors.state?.message} onChange={field.onChange} value={field.value} />}
                  />
                  <TextField
                    required
                    fullWidth
                    label="City"
                    error={!!errors.city}
                    helperText={errors.city?.message}
                    slotProps={endIcon(<Icons.city2 />)}
                    {...register("city", { required: "City is required", validate: notBlank })}
                  />
                  <TextField
                    className="md:col-span-2 xl:col-span-3"
                    required
                    fullWidth
                    multiline
                    minRows={2}
                    maxRows={5}
                    label="Address"
                    error={!!errors.address}
                    helperText={errors.address?.message}
                    {...register("address", { required: "Address is required", validate: notBlank })}
                  />
                </div>
              </Section>

              {/* Tax */}
              <Section icon={<ReceiptLongIcon fontSize="small" />} title="Tax Details">
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[20px]">
                  {upperField("gstNumber", "GST Number", GST_RE, "07ABCDE1234F1Z5", true)}
                  {upperField("panNumber", "PAN Number", PAN_RE, "ABCDE1234F", true)}
                </div>
              </Section>

              {/* Billing */}
              <Section
                icon={<ReceiptIcon fontSize="small" />}
                title="Billing Address"
                description="Address used on invoices"
                action={
                  <Button size="small" variant="outlined" startIcon={<ContentCopyIcon fontSize="small" />} onClick={copyClientToBilling} sx={{ textTransform: "none" }}>
                    Copy from client details
                  </Button>
                }
              >
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[20px]">
                  <TextField
                    required
                    fullWidth
                    label="Label"
                    placeholder="e.g. Head Office"
                    error={!!errors.billToLabel}
                    helperText={errors.billToLabel?.message}
                    slotProps={endIcon(<Icons.label />)}
                    {...register("billToLabel", { required: "Label is required", validate: notBlank })}
                  />
                  <Controller
                    name="billToCountry"
                    control={control}
                    rules={{ required: "Country is required" }}
                    render={({ field }) => <SelectCountry required label="Country" varient="outlined" error={!!errors.billToCountry} helperText={errors.billToCountry?.message} onChange={field.onChange} value={field.value} />}
                  />
                  <Controller
                    name="billToState"
                    control={control}
                    rules={{ required: "State is required" }}
                    render={({ field }) => <SelectState required label="State" varient="outlined" error={!!errors.billToState} helperText={errors.billToState?.message} onChange={field.onChange} value={field.value} />}
                  />
                  {digitField("billToPhone", "Phone", PHONE_RE, "Enter 10–12 digits", 12, <Icons.call />)}
                  {digitField("billToPincode", "Pincode", PIN_RE, "Enter a valid 6-digit pincode", 6, <Icons.tag />)}
                  {upperField("billToGst", "GST Number", GST_RE, "07ABCDE1234F1Z5", true)}
                  <TextField
                    className="md:col-span-2 xl:col-span-3"
                    required
                    fullWidth
                    multiline
                    minRows={2}
                    maxRows={4}
                    label="Address Line 1"
                    error={!!errors.billToAddresLine1}
                    helperText={errors.billToAddresLine1?.message}
                    {...register("billToAddresLine1", { required: "Address line 1 is required", validate: notBlank })}
                  />
                  <TextField
                    className="md:col-span-2 xl:col-span-3"
                    required
                    fullWidth
                    multiline
                    minRows={2}
                    maxRows={4}
                    label="Address Line 2"
                    error={!!errors.billToAddresLine2}
                    helperText={errors.billToAddresLine2?.message}
                    {...register("billToAddresLine2", { required: "Address line 2 is required", validate: notBlank })}
                  />
                </div>
              </Section>

              {/* Shipping */}
              <Section
                icon={<LocalShippingIcon fontSize="small" />}
                title="Shipping Address"
                description={shipLocked ? "Kept in sync with the billing address" : "Where goods are delivered"}
                action={<FormControlLabel control={<Switch checked={sameAsBilling} onChange={(e) => toggleSameAsBilling(e.target.checked)} />} label={<span className="text-[14px] text-slate-600">Same as billing</span>} />}
              >
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-[20px]">
                  <TextField
                    required
                    fullWidth
                    label="Label"
                    error={!!errors.shipToLabel}
                    helperText={errors.shipToLabel?.message}
                    sx={lockedSx}
                    slotProps={{ ...endIcon(<Icons.label />), htmlInput: lockedInput }}
                    {...register("shipToLabel", { required: "Label is required", validate: notBlank })}
                  />
                  <TextField
                    required
                    fullWidth
                    label="Company"
                    error={!!errors.shipToCompany}
                    helperText={errors.shipToCompany?.message}
                    sx={lockedSx}
                    slotProps={{ ...endIcon(<Icons.building />), htmlInput: lockedInput }}
                    {...register("shipToCompany", { required: "Company is required", validate: notBlank })}
                  />
                  {upperField("shipToPan", "PAN Number", PAN_RE, "ABCDE1234F", true, shipLocked)}
                  <div className={shipLocked ? "pointer-events-none opacity-80" : undefined}>
                    <Controller
                      name="shipToCountry"
                      control={control}
                      rules={{ required: "Country is required" }}
                      render={({ field }) => <SelectCountry required label="Country" varient="outlined" error={!!errors.shipToCountry} helperText={errors.shipToCountry?.message} onChange={field.onChange} value={field.value} />}
                    />
                  </div>
                  <div className={shipLocked ? "pointer-events-none opacity-80" : undefined}>
                    <Controller
                      name="shipToState"
                      control={control}
                      rules={{ required: "State is required" }}
                      render={({ field }) => <SelectState required label="State" varient="outlined" error={!!errors.shipToState} helperText={errors.shipToState?.message} onChange={field.onChange} value={field.value} />}
                    />
                  </div>
                  <TextField
                    required
                    fullWidth
                    label="City"
                    error={!!errors.shipToCity}
                    helperText={errors.shipToCity?.message}
                    sx={lockedSx}
                    slotProps={{ ...endIcon(<Icons.city2 />), htmlInput: lockedInput }}
                    {...register("shipToCity", { required: "City is required", validate: notBlank })}
                  />
                  {digitField("shipToPincode", "Pincode", PIN_RE, "Enter a valid 6-digit pincode", 6, <Icons.tag />, shipLocked)}
                  {upperField("shipToGst", "GST Number", GST_RE, "07ABCDE1234F1Z5", true, shipLocked)}
                  <Controller
                    name="clientFor"
                    control={control}
                    rules={{ required: "For is required" }}
                    render={({ field: { ref, ...field } }) => (
                      <TextField {...field} inputRef={ref} select required fullWidth label="For" error={!!errors.clientFor} helperText={errors.clientFor?.message}>
                        {CLIENT_FOR_OPTIONS.map((option) => (
                          <MenuItem key={option.value} value={option.value}>
                            {option.label}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                  />
                  <TextField
                    className="md:col-span-2 xl:col-span-3"
                    required
                    fullWidth
                    multiline
                    minRows={2}
                    maxRows={4}
                    label="Address Line 1"
                    error={!!errors.shipToAddress1}
                    helperText={errors.shipToAddress1?.message}
                    sx={lockedSx}
                    slotProps={{ htmlInput: lockedInput }}
                    {...register("shipToAddress1", { required: "Address line 1 is required", validate: notBlank })}
                  />
                  <TextField
                    className="md:col-span-2 xl:col-span-3"
                    required
                    fullWidth
                    multiline
                    minRows={2}
                    maxRows={4}
                    label="Address Line 2"
                    error={!!errors.shipToAddress2}
                    helperText={errors.shipToAddress2?.message}
                    sx={lockedSx}
                    slotProps={{ htmlInput: lockedInput }}
                    {...register("shipToAddress2", { required: "Address line 2 is required", validate: notBlank })}
                  />
                </div>
              </Section>
            </div>
          </div>

          <div className="h-[64px] shrink-0 flex items-center justify-end gap-[10px] px-[20px] border-t border-neutral-200 bg-white">
            <Button type="button" variant="outlined" color="error" startIcon={<RefreshIcon fontSize="small" />} onClick={clearForm} disabled={createClientLoading || !isDirty}>
              Reset
            </Button>
            <Button type="button" variant="text" color="inherit" onClick={requestClose} disabled={createClientLoading}>
              Cancel
            </Button>
            <LoadingButton loadingPosition="start" loading={createClientLoading} type="submit" startIcon={<Icons.save />} variant="contained">
              Save Client
            </LoadingButton>
          </div>
        </form>
      </Dialog>

      {/* Client list */}
      <div className="h-[calc(100vh-50px)] flex flex-col bg-white">
        <div className="h-[64px] shrink-0 flex items-center justify-between gap-[12px] px-[20px] border-b border-neutral-200 bg-neutral-50">
          <div className="flex items-center gap-[12px]">
            <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
              <GroupsIcon fontSize="small" />
            </div>
            <div>
              <Typography component="h1" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
                Clients
              </Typography>
              <Typography fontSize={12} className="text-slate-500">
                {totalClients} records
              </Typography>
            </div>
          </div>
          <Button variant="contained" size="small" startIcon={<Icons.add fontSize="small" />} onClick={() => setOpen(true)}>
            Add Client
          </Button>
        </div>

        <div className="min-h-[56px] shrink-0 flex flex-wrap items-center justify-end gap-[8px] px-[16px] py-[8px] border-b border-neutral-200">
          <TextField
            size="small"
            placeholder="Search name, ID, GST, email, city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            sx={{ width: 320, background: "white" }}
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
              <IconButton onClick={() => dispatch(getClient())} disabled={getClientLoading}>
                <RefreshIcon />
              </IconButton>
            </span>
          </Tooltip>
          <Button variant="outlined" size="small" startIcon={<Icons.download fontSize="small" />} disabled={!totalClients} onClick={onExport}>
            Export
          </Button>
        </div>

        <div className="flex-1 min-h-0">
          <MasterClientDetailTable gridRef={gridRef} searchText={search} className="h-full" />
        </div>
      </div>
    </>
  );
};

export default MasterClient;
