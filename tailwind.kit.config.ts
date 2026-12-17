import type { Config } from "tailwindcss";

// Tailwind for the shadcn/ui components in components/ui (the HAX component library draws its
// shadcn version with them). It is a second, separate build (npm run kit:css writes
// components/ui/shadcn.css from components/ui/shadcn.src.css), so shadcn's colour names
// (primary, muted, accent…) never touch the site's own tailwind.config.ts, which uses some of
// the same names for other colours. (Tailwind 3's @config would leak this config into the
// site's own CSS in next dev, so the build runs on its own.)
//   · Every utility is scoped to the shadcn stage ([data-ds="shadcn"]), so it only applies
//     there and outranks a same-named site utility.
//   · Colours read shadcn's CSS variables (set on the stage in ds-shadcn.css) and still take
//     an opacity modifier (bg-primary/90, ring-ring/50).
//   · dark: is the site's dark theme (html[data-hax-theme="dark"]).
//   · The components are shadcn's new-york v4 source; the few v4-only class names are written
//     the Tailwind 3 way (aria-[invalid=true]:, [field-sizing:content]).
const c = (v: string) => `color-mix(in oklab, var(--${v}) calc(<alpha-value> * 100%), transparent)`;

const config: Config = {
  content: ["./components/ui/**/*.{ts,tsx}", "./components/hax/v1/library/kit/**/*.{ts,tsx}", "./components/hax/v1/library/Previews.tsx", "./components/hax/v6/vendor/components/hax/v1/library/Previews.tsx", "./components/hax/v6/presence/**/*.{ts,tsx}", "./components/hax/v6/permission-mode/**/*.{ts,tsx}", "./components/hax/v6/activity/**/*.{ts,tsx}", "./components/hax/v6/rationale/**/*.{ts,tsx}", "./components/hax/v6/finding/**/*.{ts,tsx}", "./components/hax/v6/attribution/**/*.{ts,tsx}", "./components/hax/v6/feedback/**/*.{ts,tsx}", "./components/hax/v6/handshake/**/*.{ts,tsx}", "./components/hax/v6/stream-of-thought/**/*.{ts,tsx}", "./components/hax/v6/follow-up/**/*.{ts,tsx}", "./components/hax/v6/agent-memory/**/*.{ts,tsx}", "./components/hax/v6/task-creation/**/*.{ts,tsx}", "./components/hax/v6/task-assignment/**/*.{ts,tsx}", "./components/hax/v6/deferred-detail/**/*.{ts,tsx}", "./components/hax/v6/certainty-boundary/**/*.{ts,tsx}", "./components/hax/v6/details-dashboard/**/*.{ts,tsx}", "./components/hax/v6/capability-manifest/**/*.{ts,tsx}", "./components/hax/v6/credential-boundary/**/*.{ts,tsx}", "./components/hax/v6/assumption-surface/**/*.{ts,tsx}", "./components/hax/v6/convergence-point/**/*.{ts,tsx}", "./components/hax/v6/review-as-dialogue/**/*.{ts,tsx}", "./components/hax/v6/concurrent-workspace-awareness/**/*.{ts,tsx}", "./components/hax/v6/shared-cognitive-state/**/*.{ts,tsx}", "./components/hax/v6/priority-ranking/**/*.{ts,tsx}", "./components/hax/v6/subtask-generation/**/*.{ts,tsx}", "./components/hax/v6/disclosure-gradient/**/*.{ts,tsx}", "./components/hax/v6/lineage-view/**/*.{ts,tsx}", "./components/hax/v6/co-editing-surface/**/*.{ts,tsx}", "./components/hax/v6/workshop-card/**/*.{ts,tsx}", "./components/hax/v6/decision-record/**/*.{ts,tsx}", "./components/hax/v6/authority-gradient/**/*.{ts,tsx}", "./components/hax/v6/memory-commitment-review/**/*.{ts,tsx}", "./components/hax/v6/examples/**/*.{ts,tsx}", "./components/hax/v6/patterns/LiveStage.tsx", "./components/hax/v6/disclosure/**/*.{ts,tsx}", "./components/hax/v6/visual-input/**/*.{ts,tsx}", "./components/hax/v6/handwriting-input/**/*.{ts,tsx}", "./components/hax/v6/gesture-input/**/*.{ts,tsx}", "./components/hax/v6/structured-input/**/*.{ts,tsx}", "./components/hax/v6/suggestions/**/*.{ts,tsx}", "./components/hax/v6/madlibs/**/*.{ts,tsx}", "./components/hax/v6/prompt-enhancer/**/*.{ts,tsx}", "./components/hax/v6/modes/**/*.{ts,tsx}", "./components/hax/v6/voice-and-tone/**/*.{ts,tsx}", "./components/hax/v6/preset-styles/**/*.{ts,tsx}", "./components/hax/v6/attachments/**/*.{ts,tsx}", "./components/hax/v6/connectors/**/*.{ts,tsx}", "./components/hax/v6/mcp-connectors/**/*.{ts,tsx}", "./components/hax/v6/knowledge-bases/**/*.{ts,tsx}", "./components/hax/v6/model-selection/**/*.{ts,tsx}", "./components/hax/v6/filters/**/*.{ts,tsx}", "./components/hax/v6/parameters/**/*.{ts,tsx}", "./components/hax/v6/voice-input/**/*.{ts,tsx}", "./components/hax/v6/randomize/**/*.{ts,tsx}", "./components/hax/v6/proactive-suggestions/**/*.{ts,tsx}", "./components/hax/v6/autocomplete/**/*.{ts,tsx}", "./components/hax/v6/searching-filtering/**/*.{ts,tsx}", "./components/hax/v6/icons/**/*.{ts,tsx}", "./components/hax/v6/suggested-prompts/**/*.{ts,tsx}", "./components/hax/v6/open-input/**/*.{ts,tsx}", "./components/hax/v6/initial-cta/**/*.{ts,tsx}", "./components/hax/v6/disclaimer/**/*.{ts,tsx}", "./components/hax/v6/nudges/**/*.{ts,tsx}", "./components/hax/v6/templates/**/*.{ts,tsx}", "./components/hax/v6/example-gallery/**/*.{ts,tsx}", "./components/hax/v6/color/**/*.{ts,tsx}", "./components/hax/v6/iconography/**/*.{ts,tsx}", "./components/hax/v6/personality/**/*.{ts,tsx}", "./components/hax/v6/name/**/*.{ts,tsx}", "./components/hax/v6/avatar/**/*.{ts,tsx}", "./components/hax/v6/caveat/**/*.{ts,tsx}", "./components/hax/v6/consent/**/*.{ts,tsx}", "./components/hax/v6/structured-output/**/*.{ts,tsx}", "./components/hax/v6/variations/**/*.{ts,tsx}", "./components/hax/v6/summary/**/*.{ts,tsx}", "./components/hax/v6/multimodal-output/**/*.{ts,tsx}", "./components/hax/v6/citations/**/*.{ts,tsx}", "./components/hax/v6/confidence-indicators/**/*.{ts,tsx}", "./components/hax/v6/references/**/*.{ts,tsx}", "./components/hax/v6/error-empty-states/**/*.{ts,tsx}", "./components/hax/v6/streaming/**/*.{ts,tsx}", "./components/hax/v6/transcript/**/*.{ts,tsx}", "./components/hax/v6/processing-steps/**/*.{ts,tsx}", "./components/hax/v6/footprints/**/*.{ts,tsx}", "./components/hax/v6/controls/**/*.{ts,tsx}", "./components/hax/v6/patterns/Composer.tsx", "./components/hax/v6/preview-output/**/*.{ts,tsx}", "./components/hax/v6/sample-response/**/*.{ts,tsx}", "./components/hax/v6/verification/**/*.{ts,tsx}", "./components/hax/v6/cost-estimates/**/*.{ts,tsx}", "./components/hax/v6/action-plan/**/*.{ts,tsx}", "./components/hax/v6/shared-vision/**/*.{ts,tsx}", "./components/hax/v6/chained-action/**/*.{ts,tsx}", "./components/hax/v6/draft-mode/**/*.{ts,tsx}", "./components/hax/v6/inline-action/**/*.{ts,tsx}", "./components/hax/v6/inpainting/**/*.{ts,tsx}", "./components/hax/v6/visual-editing/**/*.{ts,tsx}", "./components/hax/v6/regenerate/**/*.{ts,tsx}", "./components/hax/v6/reply/**/*.{ts,tsx}", "./components/hax/v6/transform/**/*.{ts,tsx}", "./components/hax/v6/expand/**/*.{ts,tsx}", "./components/hax/v6/restructure/**/*.{ts,tsx}", "./components/hax/v6/restyle/**/*.{ts,tsx}", "./components/hax/v6/synthesis/**/*.{ts,tsx}", "./components/hax/v6/describe/**/*.{ts,tsx}", "./components/hax/v6/auto-fill/**/*.{ts,tsx}", "./components/hax/v6/branches/**/*.{ts,tsx}", "./components/hax/v6/saved-styles/**/*.{ts,tsx}", "./components/hax/v6/personalization/**/*.{ts,tsx}", "./components/hax/v6/model-management/**/*.{ts,tsx}", "./components/hax/v6/update-notifications/**/*.{ts,tsx}", "./components/hax/v6/contextual-resize/**/*.{ts,tsx}", "./components/hax/v6/data-ownership/**/*.{ts,tsx}", "./components/hax/v6/incognito-mode/**/*.{ts,tsx}", "./components/hax/v6/watermark/**/*.{ts,tsx}"],
  important: '[data-ds="shadcn"]',
  darkMode: ["variant", '&:is(html[data-hax-theme="dark"] *)'],
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        border: c("border"),
        input: c("input"),
        ring: c("ring"),
        background: c("background"),
        foreground: c("foreground"),
        primary: { DEFAULT: c("primary"), foreground: c("primary-foreground") },
        secondary: { DEFAULT: c("secondary"), foreground: c("secondary-foreground") },
        destructive: { DEFAULT: c("destructive"), foreground: c("primary-foreground") },
        muted: { DEFAULT: c("muted"), foreground: c("muted-foreground") },
        accent: { DEFAULT: c("accent"), foreground: c("accent-foreground") },
        popover: { DEFAULT: c("popover"), foreground: c("popover-foreground") },
        card: { DEFAULT: c("card"), foreground: c("card-foreground") },
        success: { DEFAULT: c("success"), soft: c("success-soft") },
        warning: { DEFAULT: c("warning"), soft: c("warning-soft") },
      },
      borderRadius: {
        xl: "calc(var(--radius) + 4px)",
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      // Tailwind 4's shadow scale, which shadcn v4 is drawn with
      boxShadow: {
        xs: "0 1px 2px 0 rgb(0 0 0 / 0.05)",
        sm: "0 1px 3px 0 rgb(0 0 0 / 0.1), 0 1px 2px -1px rgb(0 0 0 / 0.1)",
        md: "0 4px 6px -1px rgb(0 0 0 / 0.1), 0 2px 4px -2px rgb(0 0 0 / 0.1)",
      },
      fontFamily: {
        sans: ["Geist", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["Geist Mono", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
