import React from "react";
import { NavLink } from "react-router-dom";

const PercentageComponentLayout = (props: { children: React.ReactNode }) => {
  return (
    <div className="">
      <div className="w-full bg-white tab h-[50px] shadow z-[5] border-b border-slate-300 relative">
        <ul className="group flex items-center h-[50px]">
          <li className="h-[50px]">
            <NavLink
              end
              to="/master-components/percentage"
              className={({ isActive }) =>
                `h-[50px] text-[14px] px-[20px] flex items-center text-center ${isActive && "bg-cyan-50 border-b-[4px] border-cyan-400"} hover:bg-cyan-50`
              }
            >
              Percentage Component
            </NavLink>
          </li>
          <li className="h-[50px]">
            <NavLink
              end
              to="/master-components/report"
              className={({ isActive }) =>
                `h-[50px] text-[14px] px-[20px] flex items-center text-center ${isActive && "bg-cyan-50 border-b-[4px] border-cyan-400"} hover:bg-cyan-50`
              }
            >
              RM Planning
            </NavLink>
          </li>
          <li className="h-[50px]">
            <NavLink
              end
              to="/master-components/sku-bom-report"
              className={({ isActive }) =>
                `h-[50px] text-[14px] px-[20px] flex items-center text-center ${isActive && "bg-cyan-50 border-b-[4px] border-cyan-400"} hover:bg-cyan-50`
              }
            >
              Multi-SKU RM Planning
            </NavLink>
          </li>
            <li className="h-[50px]">
            <NavLink
              end
              to="/master-components/purchase-history"
              className={({ isActive }) =>
                `h-[50px] text-[14px] px-[20px] flex items-center text-center ${isActive && "bg-cyan-50 border-b-[4px] border-cyan-400"} hover:bg-cyan-50`
              }
            >
              PO History
            </NavLink>
          </li>
        </ul>
      </div>
      <div className="h-[calc(100vh-100px)] bg-transparent overflow-y-auto">{props.children}</div>
    </div>
  );
};

export default PercentageComponentLayout;
