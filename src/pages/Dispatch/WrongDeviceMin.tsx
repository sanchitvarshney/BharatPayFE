import React, { useState, useRef, useEffect } from "react";
import axiosInstance from "@/api/axiosInstance";

import { showToast } from "@/utils/toasterContext";
import { useDispatch, useSelector } from "react-redux";
import {
  getWorkingData,
  getFromFieldData,
} from "@/features/areaSlice/areaSlice";
import { Controller, useForm } from "react-hook-form";
import { toast } from "@/components/ui/use-toast";
import { wrongDeviceMin } from "@/features/Dispatch/DispatchSlice";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import {
  Button,
  CircularProgress,
  FormControl,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  TextField,
} from "@mui/material";
import { LoadingButton } from "@mui/lab";

import dayjs from "dayjs";
import SelectLocationAcordingModule from "@/components/reusable/SelectLocationAcordingModule";
import FormTables from "@/table/dispatch/FormTables";
import { QrCodeScanner } from "@mui/icons-material";
import {
  DELIVERY_PARTNERS,
  getAWBLengthRange,
} from "@/constants/deliveryPartners";

type CategoryOption = { value: string; text: string };

const typeData = [
  { value: "challan", text: "Challan" },
  { value: "awb", text: "AWB" },
];
const PartnerData = DELIVERY_PARTNERS;

const WrongDeviceMin: React.FC = () => {
  const [imei, setImei] = useState<string>("");
  const [awbNo, setAwbNo] = useState<string>("");
  const [serialNo, setSerialNo] = useState<string>("");

  const [combinedRowData, setCombinedRowData] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<CategoryOption[]>([]);
  const [categoryLoading, setCategoryLoading] = useState<boolean>(false);
  const dispatch: any = useDispatch();
  const appDispatch = useAppDispatch();
  const { workingDataLoading, fieldLoading } = useSelector(
    (state: any) => state.placeMaster,
  );
  const { submitCustomFormLoading } = useAppSelector((state) => state.dispatch);

  // Refs for input fields to manage focus
  const awbNoInputRef = useRef<HTMLInputElement>(null);
  const serialNoInputRef = useRef<HTMLInputElement>(null);
  const imeiInputRef = useRef<HTMLInputElement>(null);

  // Helper function to generate unique ID
  const generateId = () => {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  };

  // Helper function to validate AWB length based on partner
  const validateAWBLength = (awbValue: string, partnerId: string): boolean => {
    if (formValues?.typeId === "awb" && !partnerId) {
      showToast("Please select a partner first", "error");
      return false;
    }

    if (partnerId) {
      const lengthRange = getAWBLengthRange(partnerId);
      if (!lengthRange) {
        showToast("Invalid delivery partner selected.", "error");
        return false;
      }

      const awbLength = awbValue.trim().length;
      if (awbLength < lengthRange.min || awbLength > lengthRange.max) {
        showToast(
          `AWB length must be between ${lengthRange.min} and ${lengthRange.max} characters for the selected partner.`,
          "error",
        );
        return false;
      }
    }

    return true;
  };

  // Helper function to add or update row
  const addOrUpdateRow = (
    field: "awbNo" | "serialNo" | "imeiNo",
    value: string,
  ) => {
    const trimmedValue = value.trim();

    if (field === "awbNo") {
      if (!validateAWBLength(trimmedValue, formValues.partnerId)) {
        return;
      }
    }

    const lastRow = combinedRowData[0];
    const canUpdateLastRowCheck = lastRow && !lastRow[field];

    const resultAwbNo =
      field === "awbNo"
        ? trimmedValue
        : canUpdateLastRowCheck
          ? lastRow?.awbNo?.trim() || ""
          : "";
    const resultSerialNo =
      field === "serialNo"
        ? trimmedValue
        : canUpdateLastRowCheck
          ? lastRow?.serialNo?.trim() || ""
          : "";

    if (resultAwbNo && resultSerialNo) {
      const isDuplicate = combinedRowData.some((row) => {
        if (canUpdateLastRowCheck && row.id === lastRow.id) return false;
        return (
          row.awbNo?.trim() === resultAwbNo &&
          row.serialNo?.trim() === resultSerialNo
        );
      });

      if (isDuplicate) {
        showToast(
          "A row with the same AWB No. and Serial No. already exists",
          "error",
        );
        return;
      }
    }

    setCombinedRowData((prevData) => {
      const lastRow = prevData[0];
      const canUpdateLastRow = lastRow && !lastRow[field];

      if (canUpdateLastRow) {
        return prevData.map((row, index) =>
          index === 0 ? { ...row, [field]: trimmedValue } : row,
        );
      } else {
        // Create a new row with only the entered field filled
        const newRow = {
          id: generateId(),
          awbNo: field === "awbNo" ? trimmedValue : "",
          serialNo: field === "serialNo" ? trimmedValue : "",
          imeiNo: field === "imeiNo" ? trimmedValue : "",
        };
        return [newRow, ...prevData];
      }
    });
  };

  const {
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<any>({
    defaultValues: {
      typeId: "",
      categoryId: "",
      locationId: null,
      partnerId: "",
    },
  });

  const formValues = watch();

  useEffect(() => {
    const fetchCategories = async () => {
      setCategoryLoading(true);
      try {
        const response = await axiosInstance.get("/wrongDevice/getWrongDeviceCategories");
        const list = response.data?.data ?? response.data ?? [];
        setCategoryData(
          (Array.isArray(list) ? list : []).map((item: any) => ({
            value: item.categoryKey,
            text: item.categoryName,
          })),
        );
      } catch (error) {
        showToast("Failed to load categories", "error");
      } finally {
        setCategoryLoading(false);
      }
    };
    fetchCategories();
  }, []);

  // Serial No is only enabled for the Walnut category
  const walnutCategoryId = categoryData.find(
    (item) => item.text?.trim().toLowerCase() === "walnut",
  )?.value;

  const onSubmit = (data: any) => {
    const payload: any = {
      from: dayjs(data?.date[0]).format("DD-MM-YYYY"),
      to: dayjs(data?.date[1]).format("DD-MM-YYYY"),
      department: data?.departmentId,
      place: data?.areaId,
    };

    //@ts-ignore
    dispatch(getWorkingData(payload)).then((res: any) => {
      if (res.payload?.data?.success) {
        toast({
          description: res.payload.data.message,
          variant: "success",
          className: "font-[500]",
          duration: 1500,
        });
      } else {
        toast({
          description: res.payload?.data?.message || "Something went wrong",
          variant: "destructive",
          className: "font-[500]",
          duration: 1500,
        });
      }
    });
  };

  const handleSubmitForm = () => {
    if (!formValues.typeId) {
      showToast("Please select a type", "error");
      return;
    }

    if (!formValues.categoryId) {
      showToast("Please select a category", "error");
      return;
    }

    if (!formValues.locationId) {
      showToast("Please select a location", "error");
      return;
    }

    if (formValues.typeId !== "challan" && !formValues.partnerId) {
      showToast("Please select a partner", "error");
      return;
    }

    if (combinedRowData.length === 0) {
      showToast(
        "Please add at least one device (AWB, Serial, or IMEI)",
        "error",
      );
      return;
    }

    const missingRemarkRow = combinedRowData.findIndex(
      (row) =>
        !String(row.serialNo ?? "").trim() && !String(row.remark ?? "").trim(),
    );
    if (missingRemarkRow !== -1) {
      showToast(
        `Row ${missingRemarkRow + 1} has no Serial No. Please select a remark`,
        "error",
      );
      return;
    }

    // Rows sharing the same AWB must each have a Unique Number
    const awbCount = new Map<string, number>();
    combinedRowData.forEach((row) => {
      const awb = String(row.awbNo ?? "").trim().toLowerCase();
      if (awb) awbCount.set(awb, (awbCount.get(awb) ?? 0) + 1);
    });
    const missingUniqueRow = combinedRowData.findIndex((row) => {
      const awb = String(row.awbNo ?? "").trim().toLowerCase();
      return (
        !!awb && (awbCount.get(awb) ?? 0) > 1 && !String(row.uniqueNo ?? "").trim()
      );
    });
    if (missingUniqueRow !== -1) {
      showToast(
        `AWB "${combinedRowData[missingUniqueRow].awbNo}" is used in multiple rows. Please enter a Unique Number for row ${missingUniqueRow + 1}`,
        "error",
      );
      return;
    }

    const uniqueValues = combinedRowData
      .map((row) => row.uniqueNo?.trim())
      .filter(Boolean);

    const hasDuplicateUnique =
      new Set(uniqueValues).size !== uniqueValues.length;

    if (hasDuplicateUnique) {
      showToast("Duplicate Unique Number found", "error");
      return;
    }

    // Prepare payload
    const payload = {
      typeId: formValues.typeId,
      categoryId: formValues.categoryId,
      locationId: formValues.locationId?.code || formValues.locationId,
      partnerId: formValues.partnerId == "" ? "--" : formValues.partnerId,
      awbNo: combinedRowData.map((row) => row.awbNo || ""),
      serialNo: combinedRowData.map((row) => row.serialNo || ""),
      imeiNo: combinedRowData.map((row) => row.imeiNo || ""),
      remark: combinedRowData.map((row) => row.remark || ""),
      unique: combinedRowData.map((row) => row.uniqueNo || ""),
    };

    appDispatch(wrongDeviceMin(payload)).then((res: any) => {
      if (res.payload?.data?.success) {
        reset();
        setCombinedRowData([]);
        setAwbNo("");
        setSerialNo("");
        setImei("");
      } else {
        showToast(
          res.payload?.data?.message || "Something went wrong",
          "error",
        );
      }
    });
  };

  const handleAwbNoKeyDown = async (
    event: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    const canProceed =
      formValues.typeId === "challan" || !!formValues.partnerId;
    if (event.key === "Enter" && awbNo && canProceed) {
      const payload: any = {
        awbNo: awbNo,
        partner:
          formValues.typeId !== "challan" ? formValues.partnerId : "CHALLAN",
      };
      try {
        //@ts-ignore
         await dispatch(getFromFieldData(payload)).unwrap();

        addOrUpdateRow("awbNo", awbNo);
        setAwbNo("");
        // Keep focus on AWB No field
        setTimeout(() => {
          awbNoInputRef.current?.focus();
        }, 0);

        event.preventDefault();
      } catch (error) {
        // Handle error if needed
      }
    }
  };

  return (
    <div className=" w-full  h-full bg-white">
      <form onSubmit={handleSubmit(onSubmit)} className="p-[0px]">
        <div className="w-full grid grid-cols-[280px,1fr] gap-[24px]">
          {/* Left: Filters */}
          <div className=" p-4  flex flex-col gap-[16px]  lg:border-r lg:border-neutral-300 lg:pr-[20px]">
            <div>
              <Controller
                name="typeId"
                control={control}
                rules={{
                  required: "Type is required",
                }}
                render={({ field }) => (
                  <FormControl
                    fullWidth
                    variant="outlined"
                    error={!!errors.typeId}
                  >
                    <InputLabel id="area-select-label">Select Type</InputLabel>
                    <Select
                      {...field}
                      labelId="area-select-label"
                      label="Select Type"
                    >
                      {typeData?.map((item: any) => (
                        <MenuItem key={item.value} value={item.value}>
                          {item.text}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
              />
              {errors.typeId && (
                <span className=" text-[12px] text-red-500">
                  {/* @ts-ignore */}
                  {errors.typeId.message}
                </span>
              )}
            </div>
            <div>
              <Controller
                name="categoryId"
                control={control}
                rules={{
                  required: "Category  is required",
                }}
                render={({ field }) => (
                  <FormControl fullWidth variant="outlined">
                    <InputLabel id="area-select-label">
                      Select Category
                    </InputLabel>
                    <Select
                      {...field}
                      labelId="area-select-label"
                      label="Select Category"
                      disabled={categoryLoading}
                    >
                      {categoryData?.map((item: any) => (
                        <MenuItem key={item.value} value={item.value}>
                          {item.text}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
              />
              {errors.date && (
                <span className=" text-[12px] text-red-500">
                  {/* @ts-ignore */}
                  {errors.date.message}
                </span>
              )}
            </div>
            <div>
              <Controller
                name="locationId"
                control={control}
                rules={{ required: "Location is required" }}
                render={({ field }) => (
                  <SelectLocationAcordingModule
                    endPoint="/deviceMin/device-inward-location"
                    value={field.value || null}
                    onChange={(value) => {
                      field.onChange(value);
                    }}
                    error={!!errors.locationId}
                    label="Location"
                  />
                )}
              />
            </div>
            <div>
              <Controller
                name="partnerId"
                control={control}
                rules={{ required: "Partner is required" }}
                render={({ field }) => (
                  <FormControl fullWidth variant="outlined">
                    <InputLabel id="partner-select-label">
                      Select Partner
                    </InputLabel>
                    <Select
                      {...field}
                      disabled={formValues.typeId === "challan"}
                      labelId="partner-select-label"
                      label="Select Partner"
                    >
                      {PartnerData?.map((item: any) => (
                        <MenuItem key={item.value} value={item.value}>
                          {item.text}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                )}
              />
            </div>
            <div className="h-[50px] p-0 flex items-center  gap-[10px] justify-end">
              <Button
                onClick={() => {
                  reset();
                  setCombinedRowData([]);
                  setAwbNo("");
                  setSerialNo("");
                  setImei("");
                }}
                variant="outlined"
                disabled={submitCustomFormLoading || workingDataLoading}
              >
                Reset
              </Button>
              <LoadingButton
                loadingPosition="start"
                onClick={handleSubmitForm}
                variant="contained"
                loading={submitCustomFormLoading}
                disabled={combinedRowData.length === 0 || workingDataLoading}
              >
                Submit
              </LoadingButton>
            </div>
          </div>

          {/* Right: Scan / entry fields + table */}
          <div className="flex flex-col  w-[calc(100%-24px)] gap-[20px] py-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-[10px]">
              {/* Awb no / Challan no */}
              <div>
                <FormControl fullWidth sx={{ mb: "10px" }} variant="outlined">
                  <TextField
                    rows={2}
                    value={awbNo}
                    label={
                      formValues.typeId === "challan" ? "Challan No" : "Awb No"
                    }
                    id="standard-adornment-qty"
                    aria-describedby="standard-weight-helper-text"
                    inputProps={{
                      "aria-label": "weight",
                    }}
                    onChange={(e) => {
                      setAwbNo(e.target.value);
                    }}
                    onKeyDown={handleAwbNoKeyDown}
                    inputRef={awbNoInputRef}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            {fieldLoading ? (
                              <CircularProgress size={20} />
                            ) : (
                              <QrCodeScanner />
                            )}
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </FormControl>
              </div>

              <div>
                <FormControl
                  fullWidth
                  sx={{ mb: "10px" }}
                  variant="outlined"
                  disabled
                >
                  <TextField
                    rows={2}
                    value={serialNo}
                    disabled={
                      !walnutCategoryId ||
                      formValues.categoryId !== walnutCategoryId
                    }
                    label="Serial Device"
                    id="standard-adornment-qty"
                    aria-describedby="standard-weight-helper-text"
                    inputProps={{
                      "aria-label": "weight",
                    }}
                    onChange={(e) => {
                      setSerialNo(e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        if (serialNo.trim()) {
                          addOrUpdateRow("serialNo", serialNo);
                          setSerialNo("");
                          // Keep focus on Serial No field
                          setTimeout(() => {
                            serialNoInputRef.current?.focus();
                          }, 0);
                        }
                        e.preventDefault();
                      }
                    }}
                    inputRef={serialNoInputRef}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            {<QrCodeScanner />}
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </FormControl>
              </div>
              {/* imie */}
              <div>
                <FormControl
                  fullWidth
                  sx={{ mb: "10px" }}
                  variant="outlined"
                  disabled
                >
                  <TextField
                    rows={2}
                    value={imei}
                    disabled
                    label="IMEI Device"
                    id="standard-adornment-qty"
                    aria-describedby="standard-weight-helper-text"
                    inputProps={{
                      "aria-label": "weight",
                    }}
                    onChange={(e) => {
                      setImei(e.target.value);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        if (imei.trim()) {
                          addOrUpdateRow("imeiNo", imei);
                          setImei("");

                          setTimeout(() => {
                            awbNoInputRef.current?.focus();
                          }, 0);
                        }
                        e.preventDefault();
                      }
                    }}
                    inputRef={imeiInputRef}
                    slotProps={{
                      input: {
                        endAdornment: (
                          <InputAdornment position="end">
                            {<QrCodeScanner />}
                          </InputAdornment>
                        ),
                      },
                    }}
                  />
                </FormControl>
              </div>
            </div>

            <div className="h-[calc(100vh-215px)] bg-red-100">
              <FormTables
                setRowdata={setCombinedRowData}
                rowData={combinedRowData}
                type={formValues.typeId}
              />
            </div>
          </div>
        </div>
      </form>
    </div>
  );
};

export default WrongDeviceMin;
