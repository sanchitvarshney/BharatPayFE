import { Input, Spin } from "antd";
import React, { useEffect } from "react";
import { useAppDispatch } from "@/hooks/useReduxHook";
import AntCompSelect from "@/components/reusable/antSelecters/AntCompSelect";
import { getPOComponentChallanDetail } from "@/features/procurement/poSlices";
import { getAvailbleQty } from "@/features/production/MaterialRequestWithoutBom/MRRequestWithoutBomSlice";
import { LocationType } from "@/components/reusable/SelectLocationAcordingModule";
import { showToast } from "@/utils/toasterContext";
import AntLocationSelectAcordinttoModule from "@/components/reusable/antSelecters/AntLocationSelectAcordinttoModule";

interface PartCodeChallanCellRendererProps {
  props: any;
  customFunction: () => void;
  pickLocation?: LocationType | null;
  gstType?: string; // "Inter State" | "Intra State"
  forceZeroGst?: boolean;
}


const COLUMNS_TO_REFRESH = [
  "partComponent",
  "pickLocation",
  "hsn",
  "qty",
  "rate",
  "remarks",
  "stock",
  "gstType",
  "gstRate",
  "cgst",
  "sgst",
  "igst",
  "taxableAmount",
  "totalAmount",
];

const getRowLocationCode = (
  rowPickLocation?: { label?: string; value?: string } | null,
  headerPickLocation?: LocationType | null
): string => {
  if (rowPickLocation?.value) return rowPickLocation.value;
  if (headerPickLocation) return headerPickLocation.code ?? headerPickLocation.sku ?? "";
  return "";
};

const toStockNumber = (stock: unknown): number | null => {
  if (stock === null || stock === undefined || stock === "") return null;
  const n = Number(stock);
  return Number.isFinite(n) ? n : null;
};


const recomputeGstValues = (data: any, gstType: string, forceZeroGst = false) => {
  const qty = Number(data.qty) || 0;
  const rate = Number(data.rate) || 0;
  if (forceZeroGst) {
    data.gstRate = "0";
  }
  const gstRate = forceZeroGst ? 0 : Number(data.gstRate) || 0;
  const taxableAmount = qty * rate;

  let cgst = 0;
  let sgst = 0;
  let igst = 0;

  if (gstType === "Intra State") {
    cgst = (taxableAmount * (gstRate / 2)) / 100;
    sgst = (taxableAmount * (gstRate / 2)) / 100;
  } else if (gstType === "Inter State") {
    igst = (taxableAmount * gstRate) / 100;
  }

  data.taxableAmount = taxableAmount;
  data.cgst = cgst;
  data.sgst = sgst;
  data.igst = igst;
  data.totalAmount = taxableAmount + cgst + sgst + igst;
};

const PartCodeChallanCellRenderer: React.FC<PartCodeChallanCellRendererProps> = ({
  props,
  customFunction,
  pickLocation = null,
  gstType = "",
  forceZeroGst = false,
}) => {
  const { value, colDef, data, api, column } = props;
  const dispatch = useAppDispatch();
  const isStockLoading = Boolean(data?._stockLoading);
  const stockNumber = toStockNumber(data?.stock);
  const stockDisplay = stockNumber != null ? String(stockNumber) : "--";

  useEffect(() => {
    customFunction();
  }, [value]);

  const updateAndRefresh = (field: string, newValue: unknown) => {
    data[field] = newValue;
    if (["qty", "rate", "gstRate"].includes(field)) {
      recomputeGstValues(data, gstType, forceZeroGst);
    }
    api.refreshCells({
      rowNodes: [props.node],
      columns: [column, ...COLUMNS_TO_REFRESH],
    });
    customFunction();
  };

  const refreshStockState = () => {
    api.refreshCells({
      rowNodes: [props.node],
      columns: ["pickLocation", "stock", "qty", "taxableAmount", "cgst", "sgst", "igst", "totalAmount"],
      force: true,
    });
  };

 
  const fetchAvailableQty = (
    itemCode: string,
    location: { label?: string; value?: string } | string | null | undefined
  ) => {
    const locationCode = typeof location === "string" ? location : location?.value ?? "";
    const reqId = (Number(data._stockReqId) || 0) + 1;
    data._stockReqId = reqId;
    data.stock = null; // clear old location's stock immediately

    if (!itemCode || !locationCode) {
      data._stockLoading = false;
      refreshStockState();
      return Promise.resolve();
    }

    data._stockLoading = true;
    refreshStockState();

    return dispatch(getAvailbleQty({ type: "RM", itemCode, location: locationCode }))
      .then((action: any) => {
        if (data._stockReqId !== reqId) return; 
        const body = action?.payload?.data;
        const stock = body?.success ? toStockNumber(body?.data?.Stock) : null;
        data.stock = stock;
        if (!body?.success && body?.message) {
          showToast(body.message, "error");
        }
        if (stock != null && Number(data.qty) > stock) {
          data.qty = String(stock);
          recomputeGstValues(data, gstType, forceZeroGst);
          showToast(`Qty adjusted to available stock (${stock})`, "error");
        }
      })
      .finally(() => {
        if (data._stockReqId !== reqId) return;
        data._stockLoading = false;
        refreshStockState();
        customFunction();
      });
  };

  useEffect(() => {
    if (colDef.field !== "stock") return;
    if (data?._stockReqId || data?._stockLoading) return;
    const itemCode = data?.partComponent?.value ?? "";
    const locationCode = getRowLocationCode(data?.pickLocation, pickLocation);
    if (itemCode && locationCode && data?.stock == null) {
      void fetchAvailableQty(itemCode, locationCode);
    }
  }, []);

  const getStockForRow = (): number | null => toStockNumber(data?.stock);

  const isDuplicatePartComponent = (partCode: string) => {
    let isDuplicate = false;
    api.forEachNode((node: { data?: { partComponent?: { value?: string } } }) => {
      if (node === props.node) return;
      if (node.data?.partComponent?.value === partCode) {
        isDuplicate = true;
      }
    });
    return isDuplicate;
  };

  const renderContent = () => {
    switch (colDef.field) {
      case "partComponent":
        return (
          <AntCompSelect
            getUom={(uomValue: string) => {
              data.uom = uomValue;
              api.refreshCells({
                rowNodes: [props.node],
                columns: [column, "partComponent", "hsn", "qty", "rate", "remarks", "uom", "stock"],
              });
              customFunction();
            }}
            onChange={(selectedValue: { label?: string; value?: string } | null) => {
           
              if (selectedValue?.value && isDuplicatePartComponent(selectedValue.value)) {
                showToast("This part code is already added", "error");
                data[colDef.field] = value || null;
                api.refreshCells({
                  rowNodes: [props.node],
                  columns: [column, ...COLUMNS_TO_REFRESH],
                  force: true,
                });
                api.redrawRows({ rowNodes: [props.node] });
                customFunction();
                return;
              }
              if (selectedValue?.value) {
                dispatch(getPOComponentChallanDetail(selectedValue.value)).then((response: any) => {
                  const res = response?.payload?.data;
                  const itemData = res?.data;

                  // Auto-fill HSN
                  if (itemData?.hsn != null) {
                    data.hsn = itemData.hsn;
                  }
                  // Auto-fill Item Rate
                  if (itemData?.itemRate != null && itemData?.itemRate !== "") {
                    data.rate = String(itemData.itemRate);
                  }
                  // Auto-fill GST Rate (0% when Bill To GST matches company GST)
                  if (forceZeroGst) {
                    data.gstRate = "0";
                  } else if (itemData?.gst_rate != null && itemData?.gst_rate !== "") {
                    data.gstRate = String(itemData.gst_rate);
                  }
                  recomputeGstValues(data, gstType, forceZeroGst);

                  api.refreshCells({
                    rowNodes: [props.node],
                    columns: [column, ...COLUMNS_TO_REFRESH],
                  });
                  customFunction();
                });
              }
              void fetchAvailableQty(
                selectedValue?.value ?? "",
                getRowLocationCode(data?.pickLocation, pickLocation)
              );
              data[colDef.field] = selectedValue;
              api.refreshCells({
                rowNodes: [props.node],
                columns: [column, ...COLUMNS_TO_REFRESH],
              });
              customFunction();
            }}
            value={
              value
                ? {
                    ...value,
                    label: value?.label || value?.text || value?.lable,
                  }
                : null
            }
          />
        );

      case "pickLocation":
        return (
          <AntLocationSelectAcordinttoModule
            endpoint="/req/without-bom/pick-location"
            loading={isStockLoading}
            onChange={(value: { label?: string; value?: string } | null) => {
              data.pickLocation = value;
              api.refreshCells({
                rowNodes: [props.node],
                columns: [column, ...COLUMNS_TO_REFRESH],
              });
              customFunction();
              void fetchAvailableQty(
                data?.partComponent?.value || "",
                getRowLocationCode(value, pickLocation)
              );
            }}
            value={value ? {
              ...value,
              label: value?.label || value?.text || value?.lable,
            } : null}
          />
        );

      case "qty": {
        const maxStock = getStockForRow();
        return (
          <Input
            suffix={data.uom}
            onChange={(e) => {
              const raw = e.target.value;
              if (!/^-?\d*\.?\d*$/.test(raw)) return;
              const numVal = raw === "" || raw === "-" ? null : Number(raw);
              if (maxStock != null && numVal != null && numVal > maxStock) {
                showToast(`Qty cannot exceed stock (${maxStock})`, "error");
                updateAndRefresh("qty", String(maxStock));
                return;
              }
              updateAndRefresh("qty", raw);
            }}
            value={value}
            placeholder={maxStock != null ? `Max ${maxStock}` : colDef.headerName}
            className="w-[100%] custom-input"
          />
        );
      }

      case "rate":
        return (
          <Input
            min={0}
            onChange={(e) => {
              if (/^-?\d*\.?\d*$/.test(e.target.value)) {
                updateAndRefresh("rate", e.target.value);
              }
            }}
            value={value}
            placeholder={colDef.headerName}
            className="w-[100%] custom-input"
          />
        );

      case "remarks":
        return (
          <Input
            onChange={(e) => updateAndRefresh("remarks", e.target.value)}
            value={value}
            type="text"
            placeholder={colDef.headerName}
            className="w-[100%] custom-input"
          />
        );

      case "stock":
        return (
          <span className="flex items-center h-full">
            {isStockLoading ? <Spin size="small" /> : stockDisplay}
          </span>
        );

      case "hsn":
        return (
          <Input
            onChange={(e) => updateAndRefresh("hsn", e.target.value)}
            value={value ?? ""}
            type="text"
            placeholder="HSN (editable)"
            className="w-[100%] custom-input"
          />
        );

      case "gstType":
        // Auto-determined from addresses – read-only display
        return (
          <span className="flex items-center h-full text-[13px] font-medium">
            {gstType || "--"}
          </span>
        );

      case "gstRate":
        return (
          <Input
            min={0}
            readOnly={forceZeroGst}
            onChange={(e) => {
              if (forceZeroGst) return;
              if (/^-?\d*\.?\d*$/.test(e.target.value)) {
                updateAndRefresh("gstRate", e.target.value);
              }
            }}
            value={forceZeroGst ? "0" : (value ?? "")}
            placeholder="GST %"
            className="w-[100%] custom-input"
            suffix="%"
          />
        );

      case "taxableAmount":
        return (
          <span className="flex items-center h-full text-[13px]">
            {data.taxableAmount != null ? Number(data.taxableAmount).toFixed(2) : "0.00"}
          </span>
        );

      case "cgst":
        return (
          <span className="flex items-center h-full text-[13px]">
            {data.cgst != null ? Number(data.cgst).toFixed(2) : "0.00"}
          </span>
        );

      case "sgst":
        return (
          <span className="flex items-center h-full text-[13px]">
            {data.sgst != null ? Number(data.sgst).toFixed(2) : "0.00"}
          </span>
        );

      case "igst":
        return (
          <span className="flex items-center h-full text-[13px]">
            {data.igst != null ? Number(data.igst).toFixed(2) : "0.00"}
          </span>
        );

      case "totalAmount":
        return (
          <span className="flex items-center h-full text-[13px] font-semibold">
            {data.totalAmount != null ? Number(data.totalAmount).toFixed(2) : "0.00"}
          </span>
        );

      default:
        return <span>{value != null ? String(value) : ""}</span>;
    }
  };

  if (data.isNew) {
    return renderContent();
  }

  // Non-editable rows – still render editable special fields
  if (colDef.field === "stock") {
    return (
      <span className="flex items-center h-full">
        {isStockLoading ? <Spin size="small" /> : stockDisplay}
      </span>
    );
  }
  if (colDef.field === "hsn") {
    return (
      <Input
        onChange={(e) => {
          data.hsn = e.target.value;
          api.refreshCells({
            rowNodes: [props.node],
            columns: [column, ...COLUMNS_TO_REFRESH],
          });
          customFunction();
        }}
        value={value ?? ""}
        type="text"
        placeholder="HSN (editable)"
        className="w-[100%] custom-input"
      />
    );
  }
  if (colDef.field === "gstRate") {
    return (
      <Input
        min={0}
        readOnly={forceZeroGst}
        onChange={(e) => {
          if (forceZeroGst) return;
          if (/^-?\d*\.?\d*$/.test(e.target.value)) {
            updateAndRefresh("gstRate", e.target.value);
          }
        }}
        value={forceZeroGst ? "0" : (value ?? "")}
        placeholder="GST %"
        className="w-[100%] custom-input"
        suffix="%"
      />
    );
  }
  if (colDef.field === "gstType") {
    return (
      <span className="flex items-center h-full text-[13px] font-medium">
        {gstType || "--"}
      </span>
    );
  }
  if (colDef.field === "taxableAmount") {
    return (
      <span className="flex items-center h-full text-[13px]">
        {data.taxableAmount != null ? Number(data.taxableAmount).toFixed(2) : "0.00"}
      </span>
    );
  }
  if (colDef.field === "cgst") {
    return (
      <span className="flex items-center h-full text-[13px]">
        {data.cgst != null ? Number(data.cgst).toFixed(2) : "0.00"}
      </span>
    );
  }
  if (colDef.field === "sgst") {
    return (
      <span className="flex items-center h-full text-[13px]">
        {data.sgst != null ? Number(data.sgst).toFixed(2) : "0.00"}
      </span>
    );
  }
  if (colDef.field === "igst") {
    return (
      <span className="flex items-center h-full text-[13px]">
        {data.igst != null ? Number(data.igst).toFixed(2) : "0.00"}
      </span>
    );
  }
  if (colDef.field === "totalAmount") {
    return (
      <span className="flex items-center h-full text-[13px] font-semibold">
        {data.totalAmount != null ? Number(data.totalAmount).toFixed(2) : "0.00"}
      </span>
    );
  }

  return <span>{value != null ? String(value) : ""}</span>;
};

export default React.memo(PartCodeChallanCellRenderer);
