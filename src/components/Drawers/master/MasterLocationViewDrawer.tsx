import React from "react";
import { CustomDrawer, CustomDrawerContent, CustomDrawerHeader, CustomDrawerTitle } from "@/components/reusable/CustomDrawer";
import { useAppSelector } from "@/hooks/useReduxHook";
import { Skeleton, Typography } from "@mui/material";
import PlaceIcon from "@mui/icons-material/Place";
import AccountTreeIcon from "@mui/icons-material/AccountTree";
import HomeWorkIcon from "@mui/icons-material/HomeWork";
import EventIcon from "@mui/icons-material/Event";
import PersonIcon from "@mui/icons-material/Person";

type Props = {
  open: boolean;
  setOpen: React.Dispatch<React.SetStateAction<boolean>>;
};

const typeLabel = (type?: string | number | null) => {
  if (type === null || type === undefined || type === "") return null;
  const t = String(type);
  if (t === "1") return "Storable";
  if (t === "0") return "Non-Storable";
  return t;
};

const Field: React.FC<{ icon: React.ReactNode; label: string; value?: React.ReactNode; loading: boolean }> = ({ icon, label, value, loading }) => (
  <div className="flex gap-[12px] py-[12px] border-b border-neutral-100 last:border-b-0">
    <div className="h-[32px] w-[32px] shrink-0 rounded-md bg-neutral-100 text-slate-500 flex items-center justify-center">{icon}</div>
    <div className="min-w-0 flex-1">
      <Typography fontSize={12} className="text-slate-500">
        {label}
      </Typography>
      {loading ? (
        <Skeleton variant="text" width="70%" height={22} />
      ) : (
        <Typography fontSize={14} fontWeight={500} className="text-slate-700 break-words whitespace-pre-line">
          {value || <span className="text-slate-400 font-normal">—</span>}
        </Typography>
      )}
    </div>
  </div>
);

const MasterLocationViewDrawer: React.FC<Props> = ({ open, setOpen }) => {
  const { getLocationDetailsLoading: loading, getLocationDetails: detail } = useAppSelector((state) => state.location);
  const type = typeLabel(detail?.loc_type);

  return (
    <CustomDrawer open={open} onOpenChange={setOpen}>
      <CustomDrawerContent side="right" className="p-0 gap-0 w-full sm:max-w-[420px] flex flex-col">
        <CustomDrawerHeader className="h-[64px] shrink-0 p-0 flex flex-row items-center gap-[12px] px-[20px] pr-[48px] bg-neutral-50 border-b border-neutral-200 space-y-0">
          <div className="h-[36px] w-[36px] shrink-0 rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
            <PlaceIcon fontSize="small" />
          </div>
          <div className="min-w-0">
            <CustomDrawerTitle className="text-[17px] text-slate-700 font-[600] leading-tight truncate">{loading ? "Location Details" : detail?.loc_name || "Location Details"}</CustomDrawerTitle>
            <Typography fontSize={12} className="text-slate-500">
              Location details
            </Typography>
          </div>
        </CustomDrawerHeader>

        <div className="flex-1 overflow-y-auto px-[20px] py-[8px]">
          {type && !loading && (
            <div className="pt-[12px]">
              <span className={`inline-flex items-center rounded-full px-[10px] py-[2px] text-[12px] font-[500] ${type === "Storable" ? "bg-green-50 text-green-700 border border-green-200" : "bg-amber-50 text-amber-700 border border-amber-200"}`}>{type}</span>
            </div>
          )}
          <Field loading={loading} icon={<PlaceIcon fontSize="small" />} label="Location Name" value={detail?.loc_name} />
          <Field loading={loading} icon={<AccountTreeIcon fontSize="small" />} label="Parent Location" value={detail?.parent_loc_name} />
          <Field loading={loading} icon={<HomeWorkIcon fontSize="small" />} label="Address" value={detail?.loc_address} />
          <Field loading={loading} icon={<EventIcon fontSize="small" />} label="Created On" value={detail?.insert_date} />
          <Field loading={loading} icon={<PersonIcon fontSize="small" />} label="Created By" value={detail?.insert_by} />
        </div>
      </CustomDrawerContent>
    </CustomDrawer>
  );
};

export default MasterLocationViewDrawer;
