import axios from "axios";
import { getToken } from "@/utils/tokenUtills";
import { v4 as uuidv4 } from "uuid";
import FingerprintJS from "@fingerprintjs/fingerprintjs";
import { showToast } from "@/utils/toasterContext";
import { getApiMessage } from "@/utils/getApiMessage";
import { getIndianFYSessionKeyForDate, isPlausibleFYSessionKey } from "@/utils/indianFinancialYear";
import { setReturnTo } from "@/utils/returnTo";
import { IP_BLOCKED_DEFAULT_MESSAGE, isIpBlockedResponse, setIpBlocked } from "@/utils/ipBlock";

let cachedFingerprint = "unknown";
let fingerprintLoading: Promise<void> | null = null;

const warmFingerprint = () => {
  if (fingerprintLoading) return fingerprintLoading;
  fingerprintLoading = (async () => {
    try {
      const fp = await FingerprintJS.load();
      const result = await fp.get();
      cachedFingerprint = result.visitorId || "unknown";
    } catch (error) {
      console.error("Failed to get fingerprint", error);
    }
  })();
  return fingerprintLoading;
};


// Create Axios instance
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_REACT_APP_API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

axiosInstance.interceptors.request.use(async (config) => {
  const token = getToken();
  const rawSession = localStorage.getItem("session");
  const savedSession =
    rawSession && isPlausibleFYSessionKey(rawSession)
      ? rawSession
      : getIndianFYSessionKeyForDate();
  const savedCompanyBranch = localStorage.getItem("companyBranch") || "BRMSC031";
 
  if (token) {
    const uniqueid = uuidv4();
    // Keep request path fast: use cached telemetry, refresh it in background.
    warmFingerprint();
    config.headers.Authorization = `Bearer ${token}`;
    config.headers["authorization"] = token;
    config.headers["session"] = savedSession;
    config.headers["companyBranch"] = savedCompanyBranch;
    config.headers["x-click-token"] = uniqueid;
    config.headers["x-fingerprint"] = cachedFingerprint;
    const menuKey = sessionStorage.getItem("menuKey");
    if (menuKey) config.headers["menuKey"] = menuKey;
    config.headers["ngrok-skip-browser-warning"] = "69420";
  }
  return config;
});

axiosInstance.interceptors.response.use(
  (response) => {
    if (isIpBlockedResponse(response.data)) {
      const message = response.data.message || IP_BLOCKED_DEFAULT_MESSAGE;
      setIpBlocked(message);
      return Promise.reject(new Error(message));
    }
    return response;
  },
  (error) => {
    const data = error.response?.data;
    if (isIpBlockedResponse(data)) {
      // Blocking overlay replaces the toast for this case.
      setIpBlocked(data.message || IP_BLOCKED_DEFAULT_MESSAGE);
      return Promise.reject(error);
    }

    if (error.response?.status === 401) {
      if (globalThis.window !== undefined) {
        setReturnTo(`${globalThis.window.location.pathname}${globalThis.window.location.search}`);
      }
      localStorage.clear();
      globalThis.window.location.href = "/login";
    }
  
    showToast(
      getApiMessage(error.response?.data?.message, error.message || "An unexpected error occurred"),
      "error",
    );

    return Promise.reject(error);
  }
 
);

export default axiosInstance;
