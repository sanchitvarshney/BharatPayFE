import { DeviceType } from "@/components/reusable/SelectSku";
import { getProductsAsync } from "@/features/master/products/productSlice";
import { useAppDispatch, useAppSelector } from "@/hooks/useReduxHook";
import { showToast } from "@/utils/toasterContext";
import { LoadingButton } from "@mui/lab";
import {
  Button,
  CircularProgress,
  Drawer,
  IconButton,
  InputAdornment,
  TextField,
} from "@mui/material";
import AccountTreeOutlinedIcon from "@mui/icons-material/AccountTreeOutlined";
import CloseIcon from "@mui/icons-material/Close";
import PlayArrowRoundedIcon from "@mui/icons-material/PlayArrowRounded";
import SearchIcon from "@mui/icons-material/Search";
import React, { useEffect, useMemo, useState } from "react";

export type SkuBomLine = { sku: DeviceType; qty: number };

type Props = {
  open: boolean;
  onClose: () => void;
  loading: boolean;
  onGenerate: (lines: SkuBomLine[]) => void;
};

const qtyInvalid = (qty: string) => {
  if (qty === "") return false;
  const value = Number(qty);
  return Number.isNaN(value) || value < 0 || !Number.isInteger(value);
};

// Products never offered in the BOM report.
const HIDDEN_PRODUCT_KEYS = new Set(["c42511e0-3a38-496e-8ff6-d52007fc81e3"]);

const GRID_COLS = "grid-cols-[44px_minmax(0,1fr)_110px_70px_120px]";

const SkuBomParamsDrawer: React.FC<Props> = ({
  open,
  onClose,
  loading,
  onGenerate,
}) => {
  const dispatch = useAppDispatch();
  const { products: allProducts, getProductsLoading } = useAppSelector(
    (state) => state.product,
  );
  const products = useMemo(
    () => allProducts.filter((p) => !HIDDEN_PRODUCT_KEYS.has(p.product_key)),
    [allProducts],
  );
  const [qtyByKey, setQtyByKey] = useState<Record<string, string>>({});
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (open && !allProducts.length) dispatch(getProductsAsync());
  }, [open, allProducts.length, dispatch]);

  const normalizedSearch = search.trim().toLowerCase();
  const visibleProducts = useMemo(
    () =>
      normalizedSearch
        ? products.filter(
            (p) =>
              p.p_name?.toLowerCase().includes(normalizedSearch) ||
              p.p_sku?.toLowerCase().includes(normalizedSearch),
          )
        : products,
    [products, normalizedSearch],
  );

  const entered = products.filter(
    (p) => Number(qtyByKey[p.product_key] || 0) > 0,
  );
  const hasInvalid = Object.values(qtyByKey).some(qtyInvalid);
  const totalDevices = entered.reduce(
    (sum, p) => sum + Number(qtyByKey[p.product_key]),
    0,
  );
  const canGenerate = entered.length > 0 && !hasInvalid;

  const handleGenerate = () => {
    if (hasInvalid) {
      showToast("Total devices must be a whole number of 0 or more", "error");
      return;
    }
    if (!entered.length) {
      showToast("Enter total devices for at least one SKU", "error");
      return;
    }
    onGenerate(
      entered.map((p) => ({
        sku: { id: p.product_key, text: `(${p.p_sku}) ${p.p_name}` },
        qty: Number(qtyByKey[p.product_key]),
      })),
    );
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      // Close on Esc or the close buttons, but not on backdrop clicks.
      onClose={(_, reason) => {
        if (reason === "escapeKeyDown") onClose();
      }}
      PaperProps={{ sx: { width: 680, maxWidth: "100%" } }}
    >
      <div className="flex h-full flex-col">
        <div className="flex h-[54px] shrink-0 items-center justify-between border-b border-zinc-300 bg-zinc-100 px-[20px]">
          <span className="flex items-center gap-[8px] font-semibold text-slate-700">
            <AccountTreeOutlinedIcon fontSize="small" className="text-cyan-700" />
            Generate BOM Report
          </span>
          <IconButton size="small" aria-label="Close" onClick={onClose}>
            <CloseIcon fontSize="small" />
          </IconButton>
        </div>

        <div className="flex shrink-0 items-center justify-between gap-[12px] border-b border-neutral-200 px-[20px] py-[12px]">
          <p className="text-[12px] text-slate-500">
            Enter total devices for each SKU to include. SKUs left at 0 are
            skipped.
          </p>
          <TextField
            size="small"
            placeholder="Search SKU or product"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            sx={{ width: 240, flexShrink: 0 }}
            slotProps={{
              input: {
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
                endAdornment: search ? (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      edge="end"
                      aria-label="Clear search"
                      onClick={() => setSearch("")}
                    >
                      <CloseIcon fontSize="small" />
                    </IconButton>
                  </InputAdornment>
                ) : undefined,
              },
            }}
          />
        </div>

        {/* SKU table */}
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div
            className={`sticky top-0 z-[1] grid ${GRID_COLS} items-center gap-[8px] border-b border-neutral-200 bg-neutral-50 px-[20px] py-[8px] text-[11px] font-bold uppercase text-slate-500`}
          >
            <span>#</span>
            <span>Product</span>
            <span>SKU</span>
            <span>Unit</span>
            <span className="text-right">Total Devices</span>
          </div>

          {getProductsLoading && !products.length ? (
            <div className="flex items-center justify-center gap-[10px] py-[40px] text-[13px] text-slate-500">
              <CircularProgress size={18} /> Loading SKUs...
            </div>
          ) : !visibleProducts.length ? (
            <div className="py-[40px] text-center text-[13px] text-slate-400">
              {products.length ? "No SKUs match your search" : "No SKUs found"}
            </div>
          ) : (
            visibleProducts.map((product, index) => {
              const value = qtyByKey[product.product_key] ?? "";
              const invalid = qtyInvalid(value);
              const active = Number(value) > 0;
              return (
                <div
                  key={product.product_key}
                  className={`grid ${GRID_COLS} items-center gap-[8px] border-b border-neutral-100 px-[20px] py-[6px] ${
                    active ? "bg-cyan-50/60" : ""
                  }`}
                >
                  <span className="text-[12px] text-slate-400">{index + 1}</span>
                  <span
                    className="truncate text-[13px] text-slate-700"
                    title={product.p_name}
                  >
                    {product.p_name}
                  </span>
                  <span className="truncate text-[12px] text-slate-600">
                    {product.p_sku}
                  </span>
                  <span className="truncate text-[12px] text-slate-500">
                    {product.units_name || "-"}
                  </span>
                  <TextField
                    type="number"
                    size="small"
                    placeholder="0"
                    value={value}
                    onChange={(event) =>
                      setQtyByKey((prev) => ({
                        ...prev,
                        [product.product_key]: event.target.value,
                      }))
                    }
                    onFocus={(event) => event.target.select()}
                    error={invalid}
                    slotProps={{
                      htmlInput: {
                        min: 0,
                        step: 1,
                        "aria-label": `Total devices for ${product.p_name}`,
                        style: {
                          textAlign: "right",
                          fontSize: 13,
                          padding: "6px 8px",
                        },
                      },
                    }}
                  />
                </div>
              );
            })
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between gap-[10px] border-t border-neutral-300 bg-neutral-50 px-[20px] py-[12px]">
          <div className="flex items-center gap-[10px] text-[13px] text-slate-500">
            <span>
              <b className="text-slate-700">{entered.length}</b> SKU
              {entered.length === 1 ? "" : "s"} ·{" "}
              <b className="text-slate-700">{totalDevices.toLocaleString()}</b>{" "}
              devices
            </span>
            {Object.keys(qtyByKey).length > 0 && (
              <Button
                size="small"
                color="inherit"
                onClick={() => setQtyByKey({})}
                sx={{ textTransform: "none", fontSize: 12 }}
              >
                Reset
              </Button>
            )}
          </div>
          <div className="flex items-center gap-[10px]">
            <Button variant="outlined" onClick={onClose}>
              Close
            </Button>
            <LoadingButton
              loading={loading}
              loadingPosition="start"
              variant="contained"
              disableElevation
              startIcon={<PlayArrowRoundedIcon />}
              onClick={handleGenerate}
              disabled={!canGenerate}
            >
              Generate
            </LoadingButton>
          </div>
        </div>
      </div>
    </Drawer>
  );
};

export default SkuBomParamsDrawer;
