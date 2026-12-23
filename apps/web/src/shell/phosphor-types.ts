import type { ComponentPropsWithoutRef, ComponentType } from "react";
import * as CubeMod from "@phosphor-icons/react/dist/csr/Cube";
import * as FolderOpenMod from "@phosphor-icons/react/dist/csr/FolderOpen";
import * as MonitorMod from "@phosphor-icons/react/dist/csr/Monitor";
import * as MoonMod from "@phosphor-icons/react/dist/csr/Moon";
import * as SunMod from "@phosphor-icons/react/dist/csr/Sun";

type PhosphorIconComponent = ComponentType<
  ComponentPropsWithoutRef<"svg"> & {
    size?: string | number;
    weight?: "thin" | "light" | "regular" | "bold" | "fill" | "duotone";
    color?: string;
    mirrored?: boolean;
  }
>;

function pickIcon(mod: unknown, name: string): PhosphorIconComponent {
  return (mod as Record<string, PhosphorIconComponent>)[name]!;
}

export const Cube = pickIcon(CubeMod, "Cube");
export const FolderOpen = pickIcon(FolderOpenMod, "FolderOpen");
export const Monitor = pickIcon(MonitorMod, "Monitor");
export const Moon = pickIcon(MoonMod, "Moon");
export const Sun = pickIcon(SunMod, "Sun");
