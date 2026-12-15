import axiosInstance from "@/api/axiosInstance";
import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { AxiosResponse } from "axios";
import { ComponentPoDetailsResponse, PoListResponse, PoStateType } from "./poTypes";

const initialState: PoStateType = {
  data: [],
  loading: false,
  error: null,
  managePoData: [],
  dateRange:null,
  formData:null,
  printLoading:false,
  cancelLoading:false,
  fetchPODataLoading:false,
  fetchPOData:[],
  completedPoData:[],
  submitPOMINLoading:false,
  shortCloseLoading:false,
  uploadMinInvoiceLoading:false,
  componentPoDetailsLoading:false,
};

export const getComponentPoDetails = createAsyncThunk<
  AxiosResponse<ComponentPoDetailsResponse>,
  { components: string[] }
>("po/getComponentPoDetails", async (payload) => {
  const response = await axiosInstance.post("/componentPercentage/getComponentPoDetails", payload);
  return response;
});
export const getListofPo = createAsyncThunk<
  AxiosResponse<PoListResponse>,
  { wise: "powise" | "datewise" | "vendorwise" | string ; data: string; limit: number; page: number }
>("po/fetchPendingData4PO", async (payload) => {

  const response = await axiosInstance.get(
    payload.wise === "powise"
      ? `/po/fetchPendingData4PO?wise=powise&data=${payload.data}&limit=${payload.limit}&page=${payload.page}`
      : `/po/fetchPendingData4PO?wise=datewise&data=${payload.data}&limit=${payload.limit}&page=${payload.page}`
  );

  return response;
});

export const getListofCompletedPo = createAsyncThunk<
  AxiosResponse<PoListResponse>,
  { wise: "powise" | "datewise" | "vendorwise" | string ; data: string; limit: number; page: number; status?: string }
>("po/fetchCompletedData4PO", async (payload) => {
  const wise = payload.wise === "powise" ? "powise" : "datewise";
  const params: Record<string, string | number> = { wise, data: payload.data, limit: payload.limit, page: payload.page };
  if (wise === "datewise" && payload.status) params.status = payload.status;
  const response = await axiosInstance.get("/po/fetchCompletePO", { params });

  return response.data;
});

export const createPO = createAsyncThunk<AxiosResponse<any>, any>("po/createPO", async (payload) => {
  const response = await axiosInstance.post("/po/createPO", payload);
  return response;
});

export const updatePO = createAsyncThunk<AxiosResponse<any>, any>("po/updatePO", async (payload) => {
  const response = await axiosInstance.put("/po/updateData4Update", payload);
  return response;
});

export const cancelPO = createAsyncThunk<AxiosResponse<any>, any>("po/cancelPO", async (payload) => {
  const response = await axiosInstance.post("/po/cancelPO", payload);
  return response;
});

export const fetchPOData = createAsyncThunk<AxiosResponse<any>, any>("po/fetchPOData", async (payload) => {
  const response = await axiosInstance.get(`/po/fetchComponentList4PO?poid=${payload.id}`);
  return response.data;
});

export const getPODetail = createAsyncThunk<AxiosResponse<any>, any>("po/getPODetail", async (payload) => {
  const response = await axiosInstance.get(`/po/fetchData4Update?pono=${payload.id}`);
  return response.data;
});

export const createPartCodeChallan = createAsyncThunk<AxiosResponse<any>, any>("po/createPartCodeChallan", async (payload) => {
  const response = await axiosInstance.post("/challan/partcodeChallan", payload);
  return response;
});

export const updatePartCodeChallan = createAsyncThunk<AxiosResponse<any>, any>("po/updatePartCodeChallan", async (payload) => {
  const response = await axiosInstance.post("/challan/editPerforma", payload);
  return response;
});

export const getPartCodeChallanDetail = createAsyncThunk<AxiosResponse<any>, { id: string }>("po/getPartCodeChallanDetail", async (payload) => {
  const response = await axiosInstance.post("/challan/fetchPerforma", { challanId: payload.id });
  return response;
});
export const getPOComponentDetail = createAsyncThunk<AxiosResponse<any>, any>("po/getPOComponentDetail", async (payload) => {
  const response = await axiosInstance.get(`/po/getComponentDetailsByCodeV2/${payload?.id}?ven_id=${payload?.vendor_id}`);
  return response;
});
export const getPOComponentChallanDetail = createAsyncThunk<AxiosResponse<any>, any>("pogetPOComponentChallanDetail", async (payload) => {

  const response = await axiosInstance.get(`/po/getComponentDetailsByCode/${payload}`);
  return response;
});

export const getPartCodeChallanNo = createAsyncThunk<AxiosResponse<any>, void>("po/getPartCodeChallanNo", async () => {
  const response = await axiosInstance.get("/challan/nextChallan");
  return response;
});

export const cancelPartCodeChallan = createAsyncThunk<AxiosResponse<any>, { challanId: string; reason: string }>("po/cancelPartCodeChallan", async (payload) => {
  const response = await axiosInstance.post("/challan/cancelPerforma", payload);
  return response;
});

export const fetchDataForMIN   = createAsyncThunk<AxiosResponse<any>, string>("po/fetchDataForMIN", async (id) => {
  const response = await axiosInstance.get(`/po/fetchData4MIN?pono=${id}`);
  return response;
});

export const submitPOMIN = createAsyncThunk<AxiosResponse<any>, any>("po/submitPOMIN", async (payload) => {
  const response = await axiosInstance.post("/po/poMIN", payload);
  return response;
});

export const checkInvoiceId = createAsyncThunk<AxiosResponse<any>, string>("po/checkInvoiceId", async (invoice) => {
  const response = await axiosInstance.get(`/po/checkInvoiceId?invoice=${encodeURIComponent(invoice)}`);
  return response;
});

export const shortClosePOItems = createAsyncThunk<
  AxiosResponse<any>,
  { po_number: string; ids: (string | number)[] }
>("po/shortClosePOItems", async (payload, { rejectWithValue }) => {
  try {
    const response = await axiosInstance.post("/po/updatePOItemStatus", payload);
    return response;
  } catch (error: any) {
    return rejectWithValue(error.response?.data ?? { message: error.message });
  }
});

export const uploadMinInvoice = createAsyncThunk<
  any, // Define the type of the data you expect to return
  { files: File } // Define the type of the argument you expect
>("/po/uploadInvoice", async ({ files }) => {
  const formData = new FormData();

  formData.append("files", files); // Append the file to FormData

  const response = await axiosInstance.post(
    "/po/uploadInvoice",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data", // Set appropriate headers
      },
    }
  );

  return response.data;
});

export const poPrint = createAsyncThunk<AxiosResponse<any>, { id: string }>(
  "/poPrint",
  async (data, { rejectWithValue }) => {
    try {
      const response = await axiosInstance.get(`/po/printPo?poid=${data.id}`, {
        responseType: "blob",
      });

      // Create blob URL and trigger download
      const blob = new Blob([response.data], { type: "application/pdf" });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `PO_${data.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      // Return success response
      return {
        success: true,
        data: null,
        message: "PDF downloaded successfully",
      } as any;
    } catch (error: any) {
      // Return error response using rejectWithValue
      return rejectWithValue({
        success: false,
        data: null,
        message: error.message || "Failed to download PDF",
        error: error,
      } as any);
    }
  }
);

const procurementPoSlice = createSlice({
  name: "procurementPo",
  initialState,
  reducers: {
    setDateRange(state, action: any) {
      state.dateRange = action.payload;
    },
    setFormData(state, action: any) {
      state.formData = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(getListofPo.pending, (state) => {
        state.loading = true;
      })
      .addCase(getListofPo.fulfilled, (state, action) => {
        state.loading = false;
        const body: any = action.payload?.data;
        // No records → clear, so rows from the previous search don't stay on screen
        state.managePoData = body?.success !== false && Array.isArray(body?.data) ? body : [];
      })
      .addCase(getListofPo.rejected, (state, action) => {
        state.loading = false;
        state.managePoData = [];
        state.error = action.error.message;
      })
      .addCase(uploadMinInvoice.pending, (state) => {
        state.uploadMinInvoiceLoading = true;
      })
      .addCase(uploadMinInvoice.fulfilled, (state) => {
        state.uploadMinInvoiceLoading = false;
       })
      .addCase(uploadMinInvoice.rejected, (state, action) => {
        state.uploadMinInvoiceLoading = false;
        state.error = action.error.message;
      })
      .addCase(submitPOMIN.pending, (state) => {
        state.submitPOMINLoading = true;
      })
      .addCase(submitPOMIN.fulfilled, (state) => {
        state.submitPOMINLoading = false;
      })
      .addCase(submitPOMIN.rejected, (state, action) => {
        state.submitPOMINLoading = false;
        state.error = action.error.message;
      })
      .addCase(shortClosePOItems.pending, (state) => {
        state.shortCloseLoading = true;
      })
      .addCase(shortClosePOItems.fulfilled, (state) => {
        state.shortCloseLoading = false;
      })
      .addCase(shortClosePOItems.rejected, (state, action) => {
        state.shortCloseLoading = false;
        state.error = action.error.message;
      })
      .addCase(fetchDataForMIN.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchDataForMIN.fulfilled, (state) => {
        state.loading = false;
       })
      .addCase(fetchDataForMIN.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(getListofCompletedPo.pending, (state) => {
        state.loading = true;
      })
      .addCase(getListofCompletedPo.fulfilled, (state, action) => {
        state.loading = false;
        const res: any = action.payload;
        const body: any = res?.data;
        // Rows may be at res.data (with pagination beside it) or nested at res.data.data
        const rows = Array.isArray(body?.data) ? body.data : Array.isArray(body) ? body : null;
        const pagination = body?.pagination ?? res?.pagination ?? null;
        const failed = res?.success === false || body?.success === false;
        // No records → clear, so rows from the previous search don't stay on screen
        state.completedPoData = !failed && rows ? { data: rows, pagination } : [];
      })
      .addCase(getListofCompletedPo.rejected, (state, action) => {
        state.loading = false;
        state.completedPoData = [];
        state.error = action.error.message;
      })
      .addCase(getPODetail.pending, (state) => {
        state.loading = true;
      })
      .addCase(getPODetail.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(getPODetail.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(fetchPOData.pending, (state) => {
        state.fetchPODataLoading = true;
      })
      .addCase(fetchPOData.fulfilled, (state, action) => {
        state.fetchPODataLoading = false;
        state.fetchPOData = action.payload.data;
      })
      .addCase(fetchPOData.rejected, (state, action) => {
        state.fetchPODataLoading = false;
        state.error = action.error.message;
      })
      .addCase(poPrint.pending, (state) => {
        state.printLoading = true;
      })
      .addCase(poPrint.fulfilled, (state) => {
        state.printLoading = false;
       })
      .addCase(poPrint.rejected, (state, action) => {
        state.printLoading = false;
        state.error = action.error.message;
      })
      .addCase(cancelPO.pending, (state) => {
        state.cancelLoading = true;
      })
      .addCase(cancelPO.fulfilled, (state) => {
        state.cancelLoading = false;
      })
      .addCase(cancelPO.rejected, (state, action) => {
        state.cancelLoading = false;
        state.error = action.error.message;
      })
      .addCase(createPO.pending, (state) => {
        state.loading = true;
      })
      .addCase(createPO.fulfilled, (state, action) => {
        state.loading = false;
 
        state.managePoData = action.payload.data;
      })
      .addCase(createPO.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(updatePO.pending, (state) => {
        state.loading = true;
      })
      .addCase(updatePO.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(updatePO.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(getComponentPoDetails.pending, (state) => {
        state.componentPoDetailsLoading = true;
      })
      .addCase(getComponentPoDetails.fulfilled, (state) => {
        state.componentPoDetailsLoading = false;
      })
      .addCase(getComponentPoDetails.rejected, (state, action) => {
        state.componentPoDetailsLoading = false;
        state.error = action.error.message;
      })
      .addCase(createPartCodeChallan.pending, (state) => {
        state.loading = true;
      })
      .addCase(createPartCodeChallan.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(createPartCodeChallan.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(updatePartCodeChallan.pending, (state) => {
        state.loading = true;
      })
      .addCase(updatePartCodeChallan.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(updatePartCodeChallan.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(getPartCodeChallanDetail.pending, (state) => {
        state.loading = true;
      })
      .addCase(getPartCodeChallanDetail.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(getPartCodeChallanDetail.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(getPartCodeChallanNo.pending, (state) => {
        state.loading = true;
      })
      .addCase(getPartCodeChallanNo.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(getPartCodeChallanNo.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      })
      .addCase(cancelPartCodeChallan.pending, (state) => {
        state.loading = true;
      })
      .addCase(cancelPartCodeChallan.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(cancelPartCodeChallan.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message;
      });
  },
});

export const { setDateRange, setFormData } = procurementPoSlice.actions;

export default procurementPoSlice.reducer;
