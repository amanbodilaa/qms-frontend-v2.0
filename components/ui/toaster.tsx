"use client";

import { Toaster as Sonner } from "sonner";

type ToasterProps = React.ComponentProps<typeof Sonner>;

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme="dark"
      position="top-right"
      expand={true}
      richColors={false}
      closeButton={true}
      duration={4000}
      className="toaster group"
      style={{
        zIndex: 9999,
      }}
      toastOptions={{
        style: {
          background: "#161b22",
          border: "1px solid #30363d",
          color: "#e6edf3",
        },
        classNames: {
          toast:
            "group toast group-[.toaster]:bg-[#161b22] group-[.toaster]:text-[#e6edf3] group-[.toaster]:border-[#30363d] group-[.toaster]:shadow-lg",
          description: "group-[.toast]:text-[#8b949e]",
          actionButton:
            "group-[.toast]:bg-[#58A6FF] group-[.toast]:text-white",
          cancelButton:
            "group-[.toast]:bg-[#21262d] group-[.toast]:text-[#8b949e]",
          error: "group-[.toast]:!bg-[#F85149]/10 group-[.toast]:!border-[#F85149]/30 group-[.toast]:!text-[#F85149]",
          success: "group-[.toast]:!bg-[#3FB950]/10 group-[.toast]:!border-[#3FB950]/30 group-[.toast]:!text-[#3FB950]",
          warning: "group-[.toast]:!bg-[#D29922]/10 group-[.toast]:!border-[#D29922]/30 group-[.toast]:!text-[#D29922]",
          info: "group-[.toast]:!bg-[#58A6FF]/10 group-[.toast]:!border-[#58A6FF]/30 group-[.toast]:!text-[#58A6FF]",
        },
      }}
      {...props}
    />
  );
};

export { Toaster };
