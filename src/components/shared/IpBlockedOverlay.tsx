import { useSyncExternalStore } from "react";
import { Backdrop, Button, Typography } from "@mui/material";
import BlockIcon from "@mui/icons-material/Block";
import { getIpBlocked, subscribeIpBlocked } from "@/utils/ipBlock";

/** Full-screen, non-dismissable overlay shown when the API rejects this IP (code: "NET_ERROR"). */
const IpBlockedOverlay = () => {
  const message = useSyncExternalStore(subscribeIpBlocked, getIpBlocked);

  return (
    <Backdrop
      open={!!message}
      sx={{
        zIndex: (theme) => theme.zIndex.modal + 100,
        backgroundColor: "rgba(255, 255, 255, 0.6)",
        backdropFilter: "blur(4px)",
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="ip-blocked-title"
        className="bg-white rounded-xl shadow-2xl border max-w-[460px] w-[90%] p-[32px] flex flex-col items-center text-center gap-[12px]"
      >
        <div className="w-[64px] h-[64px] rounded-full bg-red-50 flex items-center justify-center">
          <BlockIcon sx={{ fontSize: 36 }} className="text-red-600" />
        </div>
        <Typography id="ip-blocked-title" variant="h6" fontWeight={600}>
          Access Blocked
        </Typography>
        <Typography color="text.secondary">{message}</Typography>

        <Button variant="contained" sx={{ mt: 1 }} onClick={() => window.location.reload()}>
          Retry
        </Button>
      </div>
    </Backdrop>
  );
};

export default IpBlockedOverlay;
