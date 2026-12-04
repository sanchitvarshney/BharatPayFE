import React, { useRef, useState } from "react";
import { Button, Dialog, DialogActions, DialogContent, IconButton, InputAdornment, LinearProgress, TextField, Tooltip, Typography } from "@mui/material";
import LoadingButton from "@mui/lab/LoadingButton";
import WarningAmberIcon from "@mui/icons-material/WarningAmber";
import DeleteForeverIcon from "@mui/icons-material/DeleteForever";
import DeleteOutlineIcon from "@mui/icons-material/DeleteOutline";
import QrCodeScannerIcon from "@mui/icons-material/QrCodeScanner";
import ClearIcon from "@mui/icons-material/Clear";
import CheckCircleOutlineIcon from "@mui/icons-material/CheckCircleOutline";
import axiosInstance from "@/api/axiosInstance";
import { showToast } from "@/utils/toasterContext";

type DeletedEntry = { serial: string; at: string };

const DeletionMonoPage: React.FC = () => {
  const [monoInput, setMonoInput] = useState<string>("");
  const [confirmText, setConfirmText] = useState<string>("");
  const [openConfirmDialog, setOpenConfirmDialog] = useState<boolean>(false);
  const [deleteLoading, setDeleteLoading] = useState<boolean>(false);
  const [history, setHistory] = useState<DeletedEntry[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const serial = monoInput.trim();
  const confirmMatches = confirmText.trim() === serial && serial.length > 0;

  const openConfirm = () => {
    if (!serial) {
      showToast("Please enter a Mono number to delete", "warning");
      return;
    }
    setConfirmText("");
    setOpenConfirmDialog(true);
  };

  const handleCloseDialog = () => {
    if (!deleteLoading) setOpenConfirmDialog(false);
  };

  const handleConfirmDelete = async () => {
    if (!confirmMatches) return;
    setDeleteLoading(true);
    try {
      const response = await axiosInstance.post(`/swipeMachine/packaging/deleteMono`, { serial });
      if (response.data?.success) {
        showToast(response.data?.message || "Mono deleted successfully", "success");
        setHistory((prev) => [{ serial, at: new Date().toLocaleTimeString() }, ...prev].slice(0, 10));
        setMonoInput("");
        setOpenConfirmDialog(false);
        setTimeout(() => inputRef.current?.focus(), 100);
      } else {
        showToast(response.data?.message || "Failed to delete Mono", "error");
      }
    } catch (error: any) {
      const errorMessage = error.response?.data?.message?.msg || error.response?.data?.message || "An error occurred while deleting Mono";
      showToast(typeof errorMessage === "string" ? errorMessage : "An error occurred while deleting Mono", "error");
    } finally {
      setDeleteLoading(false);
    }
  };

  return (
    <div className="h-[calc(100vh-50px)] flex flex-col bg-white">
      {/* Page header */}
      <div className="h-[64px] shrink-0 flex items-center gap-[12px] px-[20px] border-b border-neutral-200 bg-neutral-50">
        <div className="h-[36px] w-[36px] rounded-md bg-red-100 text-red-600 flex items-center justify-center">
          <DeleteOutlineIcon fontSize="small" />
        </div>
        <div>
          <Typography component="h1" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
            Delete Mono
          </Typography>
          <Typography fontSize={12} className="text-slate-500">
            Permanently remove a Mono and its packaging records
          </Typography>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto bg-neutral-50">
        <div className="max-w-[560px] mx-auto px-[16px] py-[32px] flex flex-col gap-[20px]">
          {/* Delete card */}
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              openConfirm();
            }}
            className="rounded-lg border border-neutral-200 bg-white"
          >
            <div className="p-[20px] flex flex-col gap-[20px]">
              <div className="flex gap-[12px] rounded-md border border-amber-200 bg-amber-50 px-[14px] py-[12px]">
                <WarningAmberIcon className="text-amber-600 mt-[1px]" fontSize="small" />
                <div className="text-[13px] text-amber-900 leading-relaxed">
                  <p className="font-[600] mb-[2px]">This action cannot be undone</p>
                  <p>Deleting a Mono permanently removes it along with all associated data, records and references. Double-check the number before proceeding.</p>
                </div>
              </div>

              <TextField
                inputRef={inputRef}
                fullWidth
                required
                autoFocus
                label="Mono Number"
                placeholder="Scan or type the Mono number"
                value={monoInput}
                onChange={(e) => setMonoInput(e.target.value)}
                helperText="Press Enter to continue"
                slotProps={{
                  input: {
                    startAdornment: (
                      <InputAdornment position="start">
                        <QrCodeScannerIcon fontSize="small" className="text-slate-400" />
                      </InputAdornment>
                    ),
                    endAdornment: monoInput ? (
                      <InputAdornment position="end">
                        <Tooltip title="Clear">
                          <IconButton
                            size="small"
                            onClick={() => {
                              setMonoInput("");
                              inputRef.current?.focus();
                            }}
                          >
                            <ClearIcon fontSize="small" />
                          </IconButton>
                        </Tooltip>
                      </InputAdornment>
                    ) : undefined,
                  },
                }}
              />
            </div>

            <div className="h-[60px] flex items-center justify-end gap-[10px] px-[20px] border-t border-neutral-200 bg-neutral-50 rounded-b-lg">
              <Button type="submit" variant="contained" color="error" disabled={!serial} startIcon={<DeleteForeverIcon />}>
                Delete Mono
              </Button>
            </div>
          </form>

          {/* Session history */}
          {history.length > 0 && (
            <div className="rounded-lg border border-neutral-200 bg-white">
              <div className="px-[20px] py-[12px] border-b border-neutral-200 flex items-center justify-between">
                <Typography fontSize={12} fontWeight={600} className="uppercase tracking-wide text-slate-500">
                  Deleted this session ({history.length})
                </Typography>
                <Button size="small" color="inherit" onClick={() => setHistory([])} sx={{ textTransform: "none", color: "text.secondary" }}>
                  Clear
                </Button>
              </div>
              <ul className="divide-y divide-neutral-100">
                {history.map((h, i) => (
                  <li key={`${h.serial}-${i}`} className="flex items-center gap-[10px] px-[20px] py-[10px]">
                    <CheckCircleOutlineIcon fontSize="small" className="text-green-600" />
                    <span className="flex-1 font-mono text-[14px] text-slate-700 truncate">{h.serial}</span>
                    <span className="text-[12px] text-slate-400">{h.at}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Confirmation dialog */}
      <Dialog fullWidth maxWidth="xs" open={openConfirmDialog} onClose={handleCloseDialog} aria-labelledby="delete-dialog-title">
        {deleteLoading && <LinearProgress color="error" />}
        <form
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            handleConfirmDelete();
          }}
        >
          <DialogContent sx={{ pt: 3 }}>
            <div className="flex flex-col items-center text-center gap-[12px]">
              <div className="h-[48px] w-[48px] rounded-full bg-red-100 text-red-600 flex items-center justify-center">
                <DeleteForeverIcon />
              </div>
              <Typography id="delete-dialog-title" fontSize={18} fontWeight={600} className="text-slate-800">
                Delete this Mono?
              </Typography>
              <span className="inline-block max-w-full break-all rounded-md bg-neutral-100 border border-neutral-200 px-[10px] py-[4px] font-mono text-[14px] text-slate-800">{serial}</span>
              <Typography fontSize={13} className="text-slate-500">
                This will permanently delete the Mono and all associated data. This cannot be undone.
              </Typography>
            </div>

            <TextField
              fullWidth
              autoFocus
              size="small"
              sx={{ mt: 3 }}
              label="Type the Mono number to confirm"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              disabled={deleteLoading}
              error={!!confirmText && !confirmMatches}
              helperText={confirmText && !confirmMatches ? "Doesn't match the Mono number" : " "}
              autoComplete="off"
            />
          </DialogContent>
          <DialogActions sx={{ px: 3, pb: 2.5, pt: 0 }}>
            <Button disabled={deleteLoading} onClick={handleCloseDialog} variant="outlined" color="inherit" fullWidth>
              Cancel
            </Button>
            <LoadingButton type="submit" loading={deleteLoading} loadingPosition="start" disabled={!confirmMatches} variant="contained" color="error" startIcon={<DeleteForeverIcon />} fullWidth>
              {deleteLoading ? "Deleting..." : "Delete"}
            </LoadingButton>
          </DialogActions>
        </form>
      </Dialog>
    </div>
  );
};

export default DeletionMonoPage;
