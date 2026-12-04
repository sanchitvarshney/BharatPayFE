import { Autocomplete, Checkbox, Chip, FormControlLabel, TextField, Typography } from "@mui/material";
import React, { useState } from "react";
import DescriptionOutlinedIcon from "@mui/icons-material/DescriptionOutlined";

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section className="bg-white border border-neutral-200 rounded-lg shadow-sm overflow-hidden">
    <div className="h-[44px] px-[20px] flex items-center border-b border-neutral-200 bg-neutral-50">
      <Typography fontSize={12} fontWeight={600} className="uppercase tracking-wide text-slate-500">
        {title}
      </Typography>
    </div>
    <div className="p-[20px]">{children}</div>
  </section>
);

const MasterReport: React.FC = () => {
  const chipLabels = ["All", "Sale Order Code", "Shipment Code", "Sale Order Item Code", "SKU Code", "Shelf Code", "Batch Code", "Facility Code", "Quantity", "Status Code"];
  const [checkedState, setCheckedState] = useState(chipLabels.map(() => false));

  const handleChipClick = (index: number) => {
    setCheckedState((prevState) => prevState.map((checked, i) => (i === index ? !checked : checked)));
  };

  return (
    <div className="bg-slate-50 h-[calc(100vh-50px)] flex flex-col">
      <div className="h-[64px] shrink-0 flex items-center gap-[12px] px-[20px] bg-white border-b border-neutral-200">
        <div className="h-[36px] w-[36px] rounded-md bg-cyan-100 text-cyan-700 flex items-center justify-center">
          <DescriptionOutlinedIcon fontSize="small" />
        </div>
        <div>
          <Typography component="h1" fontSize={17} fontWeight={600} className="text-slate-700 leading-tight">
            Download Report
          </Typography>
          <Typography fontSize={12} className="text-slate-500">
            Choose a report, its columns and filters
          </Typography>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-[16px]">
        <div className="max-w-[960px] mx-auto flex flex-col gap-[16px]">
          <Section title="Choose report type">
            <Autocomplete
              options={[
                { id: 1, label: "Sales Report" },
                { id: 2, label: "Inventory Report" },
                { id: 3, label: "Employee Report" },
                { id: 4, label: "Financial Report" },
              ]}
              getOptionLabel={(option) => option.label}
              renderInput={(params) => <TextField {...params} size="small" label="Report type" placeholder="Select a report type" />}
              isOptionEqualToValue={(option, value) => option.id === value?.id}
              sx={{ maxWidth: 400 }}
            />
          </Section>

          <Section title="Report schedule">
            <FormControlLabel className="text-slate-600" control={<Checkbox defaultChecked />} label="Schedule Report" />
          </Section>

          <Section title="Choose columns">
            <div className="flex items-center gap-[8px] flex-wrap">
              {chipLabels.map((label, index) => (
                <Chip
                  key={label}
                  label={label}
                  clickable
                  variant={checkedState[index] ? "filled" : "outlined"}
                  color={checkedState[index] ? "primary" : "default"}
                  onClick={() => handleChipClick(index)}
                  sx={{ fontSize: 13, fontWeight: 500 }}
                />
              ))}
            </div>
          </Section>

          <Section title="Filters">
            <div className="border border-neutral-200 rounded-md overflow-hidden">
              <div className="h-[40px] bg-neutral-100 grid grid-cols-[50px_1fr_1fr] items-center text-[13px] font-semibold text-slate-600">
                <div>
                  <Checkbox size="small" />
                </div>
                <div>Name</div>
                <div>Value</div>
              </div>
              <div className="grid grid-cols-[50px_1fr_1fr] items-center border-t border-neutral-200 text-[14px] text-slate-700">
                <div>
                  <Checkbox size="small" />
                </div>
                <div>Sales code</div>
                <div className="p-[6px] pr-[12px]">
                  <TextField fullWidth size="small" placeholder="Enter value" />
                </div>
              </div>
            </div>
          </Section>

          <Section title="Email confirmation">
            <FormControlLabel className="text-slate-600" control={<Checkbox defaultChecked />} label="Send an email on job completion" />
          </Section>
        </div>
      </div>
    </div>
  );
};

export default MasterReport;
