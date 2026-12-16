"use client"

// shadcn/ui (MIT). Changed for this kit: one theme from kit.config.json, so next-themes is not needed.
import { CircleCheckIcon, InfoIcon, Loader2Icon, OctagonXIcon, TriangleAlertIcon } from "lucide-react"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { config } from "@/lib/config"

const Toaster = ({ ...props }: ToasterProps) => {
  return (
    <Sonner
      theme={config.theme}
      position="bottom-center" // the answer scrolls to the top of a phone screen: a toast there would cover it
      className="toaster group"
      icons={{
        success: <CircleCheckIcon className="size-4" />,
        info: <InfoIcon className="size-4" />,
        warning: <TriangleAlertIcon className="size-4" />,
        error: <OctagonXIcon className="size-4" />,
        loading: <Loader2Icon className="size-4 animate-spin" />,
      }}
      style={
        {
          fontFamily: "inherit", // sonner sets a system font
          "--normal-bg": "var(--foreground)",
          "--normal-text": "var(--background)",
          "--normal-border": "var(--foreground)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      {...props}
    />
  )
}

export { Toaster }
