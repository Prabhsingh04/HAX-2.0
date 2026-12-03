"use client";
import { createContext } from "react";

// Which component kit a live preview draws in: the page's shadcn / Material switch sets it
// (PatternPreview), and LiveStage reads it. Its own module, so pages without a live preview don't
// load the stage and its stylesheets just to read this.
export type StageKit = "shadcn" | "m3";
export const StageKitContext = createContext<StageKit>("shadcn");
