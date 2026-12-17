"use client";
import { useEffect, useRef, useState, type ComponentType } from "react";
import dynamic from "next/dynamic";
import { V3_SPECS } from "./v3specs";
import { LIVE_PREVIEWS } from "./live";
import { StageKitContext } from "./stageKit";
import type { AuthoredPreview, RefPreview } from "./data";

// A pattern's live preview, exactly as Srishti's draft renders it: her HTML runs in an iframe that
// reports its own height. The controls around it (kit, where it appears, how much to show) are v6's.
//   authored (agentic): one HTML file per state in public/hax/v6/patterns/authored/<id>/
//   ref (general):      her renderer, public/hax/v6/patterns/ref/preview.html?<params>
const seg = "h6-tab rounded-full px-[14px] py-[6px] text-[13px] font-semibold leading-[20px] text-[color:var(--text-2)] aria-[selected=true]:bg-[var(--text)] aria-[selected=true]:text-white";
const tab = "h6-tab -mb-px border-b-2 border-transparent px-[2px] pb-[10px] pt-[4px] text-[14px] font-medium leading-[20px] text-[color:var(--text-3)] aria-[selected=true]:border-[var(--link)] aria-[selected=true]:text-[color:var(--text)]";
const chip = "h6-chip rounded-full border border-[var(--edge-2)] px-[14px] py-[6px] text-[13px] font-medium leading-[20px] text-[color:var(--text-2)] aria-[pressed=true]:border-[var(--cyan)] aria-[pressed=true]:bg-[var(--cyan)] aria-[pressed=true]:text-[color:var(--text)]";
const label = "font-[family-name:var(--font-mono)] text-[11px] font-medium uppercase leading-[16px] tracking-[0.96px] text-[color:var(--text-3)]";

// The frame takes the height its page reports (her renderer posts "hax-pattern-preview-height").
// Four of her previews (randomize, structured-output, variations, verification) throw in
// her script on her site too and never report, so the frame also measures its own document
// (same origin) and follows it as it changes.
function Frame({ src, title }: { src: string; title: string }) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [h, setH] = useState(320);
  useEffect(() => {
    const set = (n: number) => { if (n > 40) setH((cur) => (Math.abs(cur - n) > 1 ? n : cur)); };
    const on = (e: MessageEvent) => {
      if (e.source !== ref.current?.contentWindow || e.data?.type !== "hax-pattern-preview-height") return;
      set(Math.ceil(Number(e.data.height) || 0));
    };
    window.addEventListener("message", on);
    const f = ref.current;
    let ro: ResizeObserver | undefined;
    const measure = () => {
      const doc = f?.contentDocument;
      if (!doc?.body) return;
      const detail = doc.getElementById("detail");
      set(Math.ceil((detail ? detail.getBoundingClientRect().height + 4 : doc.body.scrollHeight)));
      ro?.disconnect();
      ro = new ResizeObserver(() => { const d = f?.contentDocument; if (d?.body) set(Math.ceil((d.getElementById("detail")?.getBoundingClientRect().height ?? 0) + 4 || d.body.scrollHeight)); });
      ro.observe(doc.body);
    };
    f?.addEventListener("load", measure);
    const late = window.setTimeout(measure, 1500);
    return () => { window.removeEventListener("message", on); f?.removeEventListener("load", measure); window.clearTimeout(late); ro?.disconnect(); };
  }, [src]);
  return (
    <div className="overflow-hidden rounded-[20px] border border-[var(--edge-2)] bg-white">
      <iframe ref={ref} src={src} title={title} scrolling="no" className="block w-full border-0 transition-[height] duration-300" style={{ height: h }} />
    </div>
  );
}

// v3's live component in place of the draft's preview, for the patterns listed in V3_PREVIEWS (23 Nov);
// loaded only on those pages, so the others don't carry v3's component kit
const V3 = dynamic(() => import("./V3Preview").then((m) => m.V3Preview), { ssr: false, loading: () => <div className="h-[420px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> });

// live React previews for one kit of an authored pattern (live.ts); loaded only on their page
const LIVE: Record<string, ComponentType<{ name: string }>> = {
  "activity-record": dynamic(() => import("../activity/ActivityRecordPreview").then((m) => m.ActivityRecordPreview), { ssr: false, loading: () => <div className="h-[620px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "inline-rationale": dynamic(() => import("../rationale/InlineRationalePreview").then((m) => m.InlineRationalePreview), { ssr: false, loading: () => <div className="h-[360px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "structured-finding": dynamic(() => import("../finding/StructuredFindingPreview").then((m) => m.StructuredFindingPreview), { ssr: false, loading: () => <div className="h-[480px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "source-attribution": dynamic(() => import("../attribution/SourceAttributionPreview").then((m) => m.SourceAttributionPreview), { ssr: false, loading: () => <div className="h-[360px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "collecting-feedback": dynamic(() => import("../feedback/FeedbackPreview").then((m) => m.FeedbackPreview), { ssr: false, loading: () => <div className="h-[360px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "pre-action-handshake": dynamic(() => import("../handshake/PreActionHandshakePreview").then((m) => m.PreActionHandshakePreview), { ssr: false, loading: () => <div className="h-[520px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "stream-of-thought": dynamic(() => import("../stream-of-thought/StreamOfThoughtPreview").then((m) => m.StreamOfThoughtPreview), { ssr: false, loading: () => <div className="h-[460px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "follow-up": dynamic(() => import("../follow-up/FollowUpPreview").then((m) => m.FollowUpPreview), { ssr: false, loading: () => <div className="h-[400px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "agent-memory": dynamic(() => import("../agent-memory/AgentMemoryPreview").then((m) => m.AgentMemoryPreview), { ssr: false, loading: () => <div className="h-[400px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "task-creation": dynamic(() => import("../task-creation/TaskCreationPreview").then((m) => m.TaskCreationPreview), { ssr: false, loading: () => <div className="h-[520px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "task-assignment": dynamic(() => import("../task-assignment/TaskAssignmentPreview").then((m) => m.TaskAssignmentPreview), { ssr: false, loading: () => <div className="h-[560px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "deferred-detail": dynamic(() => import("../deferred-detail/DeferredDetailPreview").then((m) => m.DeferredDetailPreview), { ssr: false, loading: () => <div className="h-[600px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "certainty-boundary": dynamic(() => import("../certainty-boundary/CertaintyBoundaryPreview").then((m) => m.CertaintyBoundaryPreview), { ssr: false, loading: () => <div className="h-[520px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "details-dashboard": dynamic(() => import("../details-dashboard/DetailsDashboardPreview").then((m) => m.DetailsDashboardPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "capability-manifest": dynamic(() => import("../capability-manifest/CapabilityManifestPreview").then((m) => m.CapabilityManifestPreview), { ssr: false, loading: () => <div className="h-[640px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "credential-boundary": dynamic(() => import("../credential-boundary/CredentialBoundaryPreview").then((m) => m.CredentialBoundaryPreview), { ssr: false, loading: () => <div className="h-[620px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "assumption-surface": dynamic(() => import("../assumption-surface/AssumptionSurfacePreview").then((m) => m.AssumptionSurfacePreview), { ssr: false, loading: () => <div className="h-[840px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "review-as-dialogue": dynamic(() => import("../review-as-dialogue/ReviewAsDialoguePreview").then((m) => m.ReviewAsDialoguePreview), { ssr: false, loading: () => <div className="h-[640px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "concurrent-workspace-awareness": dynamic(() => import("../concurrent-workspace-awareness/ConcurrentWorkspaceAwarenessPreview").then((m) => m.ConcurrentWorkspaceAwarenessPreview), { ssr: false, loading: () => <div className="h-[620px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "shared-cognitive-state": dynamic(() => import("../shared-cognitive-state/SharedCognitiveStatePreview").then((m) => m.SharedCognitiveStatePreview), { ssr: false, loading: () => <div className="h-[700px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "priority-ranking": dynamic(() => import("../priority-ranking/PriorityRankingPreview").then((m) => m.PriorityRankingPreview), { ssr: false, loading: () => <div className="h-[520px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "subtask-generation": dynamic(() => import("../subtask-generation/SubtaskGenerationPreview").then((m) => m.SubtaskGenerationPreview), { ssr: false, loading: () => <div className="h-[560px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "disclosure-gradient": dynamic(() => import("../disclosure-gradient/DisclosureGradientPreview").then((m) => m.DisclosureGradientPreview), { ssr: false, loading: () => <div className="h-[420px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "lineage-view": dynamic(() => import("../lineage-view/LineageViewPreview").then((m) => m.LineageViewPreview), { ssr: false, loading: () => <div className="h-[900px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "co-editing-surface": dynamic(() => import("../co-editing-surface/CoEditingSurfacePreview").then((m) => m.CoEditingSurfacePreview), { ssr: false, loading: () => <div className="h-[900px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "workshop-card": dynamic(() => import("../workshop-card/WorkshopCardPreview").then((m) => m.WorkshopCardPreview), { ssr: false, loading: () => <div className="h-[460px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "decision-record": dynamic(() => import("../decision-record/DecisionRecordPreview").then((m) => m.DecisionRecordPreview), { ssr: false, loading: () => <div className="h-[780px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "authority-gradient": dynamic(() => import("../authority-gradient/AuthorityGradientPreview").then((m) => m.AuthorityGradientPreview), { ssr: false, loading: () => <div className="h-[1000px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "memory-commitment-review": dynamic(() => import("../memory-commitment-review/MemoryCommitmentReviewPreview").then((m) => m.MemoryCommitmentReviewPreview), { ssr: false, loading: () => <div className="h-[1150px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "disclosure": dynamic(() => import("../disclosure/DisclosurePreview").then((m) => m.DisclosurePreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "visual-input": dynamic(() => import("../visual-input/VisualInputPreview").then((m) => m.VisualInputPreview), { ssr: false, loading: () => <div className="h-[640px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "handwriting-input": dynamic(() => import("../handwriting-input/HandwritingInputPreview").then((m) => m.HandwritingInputPreview), { ssr: false, loading: () => <div className="h-[600px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "gesture-input": dynamic(() => import("../gesture-input/GestureInputPreview").then((m) => m.GestureInputPreview), { ssr: false, loading: () => <div className="h-[600px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "structured-input": dynamic(() => import("../structured-input/StructuredInputPreview").then((m) => m.StructuredInputPreview), { ssr: false, loading: () => <div className="h-[720px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "suggestions": dynamic(() => import("../suggestions/SuggestionsPreview").then((m) => m.SuggestionsPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "madlibs": dynamic(() => import("../madlibs/MadlibsPreview").then((m) => m.MadlibsPreview), { ssr: false, loading: () => <div className="h-[700px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "prompt-enhancer": dynamic(() => import("../prompt-enhancer/PromptEnhancerPreview").then((m) => m.PromptEnhancerPreview), { ssr: false, loading: () => <div className="h-[720px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "modes": dynamic(() => import("../modes/ModesPreview").then((m) => m.ModesPreview), { ssr: false, loading: () => <div className="h-[640px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "voice-and-tone": dynamic(() => import("../voice-and-tone/VoiceTonePreview").then((m) => m.VoiceTonePreview), { ssr: false, loading: () => <div className="h-[640px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "preset-styles": dynamic(() => import("../preset-styles/PresetStylesPreview").then((m) => m.PresetStylesPreview), { ssr: false, loading: () => <div className="h-[700px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "attachments": dynamic(() => import("../attachments/AttachmentsPreview").then((m) => m.AttachmentsPreview), { ssr: false, loading: () => <div className="h-[700px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "connectors": dynamic(() => import("../connectors/ConnectorsPreview").then((m) => m.ConnectorsPreview), { ssr: false, loading: () => <div className="h-[640px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "mcp-connectors": dynamic(() => import("../mcp-connectors/McpConnectorsPreview").then((m) => m.McpConnectorsPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "knowledge-bases": dynamic(() => import("../knowledge-bases/KnowledgeBasesPreview").then((m) => m.KnowledgeBasesPreview), { ssr: false, loading: () => <div className="h-[700px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "model-selection": dynamic(() => import("../model-selection/ModelSelectionPreview").then((m) => m.ModelSelectionPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "filters": dynamic(() => import("../filters/FiltersPreview").then((m) => m.FiltersPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "structured-output": dynamic(() => import("../structured-output/StructuredOutputPreview").then((m) => m.StructuredOutputPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "variations": dynamic(() => import("../variations/VariationsPreview").then((m) => m.VariationsPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "summary": dynamic(() => import("../summary/SummaryPreview").then((m) => m.SummaryPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "multimodal-output": dynamic(() => import("../multimodal-output/MultimodalOutputPreview").then((m) => m.MultimodalOutputPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "citations": dynamic(() => import("../citations/CitationsPreview").then((m) => m.CitationsPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "confidence-indicators": dynamic(() => import("../confidence-indicators/ConfidenceIndicatorsPreview").then((m) => m.ConfidenceIndicatorsPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "references": dynamic(() => import("../references/ReferencesPreview").then((m) => m.ReferencesPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "preview-output": dynamic(() => import("../preview-output/PreviewOutputPreview").then((m) => m.PreviewOutputPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "sample-response": dynamic(() => import("../sample-response/SampleResponsePreview").then((m) => m.SampleResponsePreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "verification": dynamic(() => import("../verification/VerificationPreview").then((m) => m.VerificationPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "cost-estimates": dynamic(() => import("../cost-estimates/CostEstimatesPreview").then((m) => m.CostEstimatesPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "action-plan": dynamic(() => import("../action-plan/ActionPlanPreview").then((m) => m.ActionPlanPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "shared-vision": dynamic(() => import("../shared-vision/SharedVisionPreview").then((m) => m.SharedVisionPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "chained-action": dynamic(() => import("../chained-action/ChainedActionPreview").then((m) => m.ChainedActionPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "draft-mode": dynamic(() => import("../draft-mode/DraftModePreview").then((m) => m.DraftModePreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "inline-action": dynamic(() => import("../inline-action/InlineActionPreview").then((m) => m.InlineActionPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "inpainting": dynamic(() => import("../inpainting/InpaintingPreview").then((m) => m.InpaintingPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "visual-editing": dynamic(() => import("../visual-editing/VisualEditingPreview").then((m) => m.VisualEditingPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "regenerate": dynamic(() => import("../regenerate/RegeneratePreview").then((m) => m.RegeneratePreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "reply": dynamic(() => import("../reply/ReplyPreview").then((m) => m.ReplyPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "transform": dynamic(() => import("../transform/TransformPreview").then((m) => m.TransformPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "expand": dynamic(() => import("../expand/ExpandPreview").then((m) => m.ExpandPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "restructure": dynamic(() => import("../restructure/RestructurePreview").then((m) => m.RestructurePreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "restyle": dynamic(() => import("../restyle/RestylePreview").then((m) => m.RestylePreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "synthesis": dynamic(() => import("../synthesis/SynthesisPreview").then((m) => m.SynthesisPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "describe": dynamic(() => import("../describe/DescribePreview").then((m) => m.DescribePreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "auto-fill": dynamic(() => import("../auto-fill/AutoFillPreview").then((m) => m.AutoFillPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "branches": dynamic(() => import("../branches/BranchesPreview").then((m) => m.BranchesPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "saved-styles": dynamic(() => import("../saved-styles/SavedStylesPreview").then((m) => m.SavedStylesPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "personalization": dynamic(() => import("../personalization/PersonalizationPreview").then((m) => m.PersonalizationPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "model-management": dynamic(() => import("../model-management/ModelManagementPreview").then((m) => m.ModelManagementPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "update-notifications": dynamic(() => import("../update-notifications/UpdateNotificationsPreview").then((m) => m.UpdateNotificationsPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "contextual-resize": dynamic(() => import("../contextual-resize/ContextualResizePreview").then((m) => m.ContextualResizePreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "data-ownership": dynamic(() => import("../data-ownership/DataOwnershipPreview").then((m) => m.DataOwnershipPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "incognito-mode": dynamic(() => import("../incognito-mode/IncognitoModePreview").then((m) => m.IncognitoModePreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "watermark": dynamic(() => import("../watermark/WatermarkPreview").then((m) => m.WatermarkPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "streaming": dynamic(() => import("../streaming/StreamingPreview").then((m) => m.StreamingPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "error-empty-states": dynamic(() => import("../error-empty-states/ErrorEmptyStatesPreview").then((m) => m.ErrorEmptyStatesPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "transcript": dynamic(() => import("../transcript/TranscriptPreview").then((m) => m.TranscriptPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "processing-steps": dynamic(() => import("../processing-steps/ProcessingStepsPreview").then((m) => m.ProcessingStepsPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "footprints": dynamic(() => import("../footprints/FootprintsPreview").then((m) => m.FootprintsPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "controls": dynamic(() => import("../controls/ControlsPreview").then((m) => m.ControlsPreview), { ssr: false, loading: () => <div className="h-[760px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "parameters": dynamic(() => import("../parameters/ParametersPreview").then((m) => m.ParametersPreview), { ssr: false, loading: () => <div className="h-[820px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "voice-input": dynamic(() => import("../voice-input/VoiceInputPreview").then((m) => m.VoiceInputPreview), { ssr: false, loading: () => <div className="h-[600px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "randomize": dynamic(() => import("../randomize/RandomizePreview").then((m) => m.RandomizePreview), { ssr: false, loading: () => <div className="h-[600px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "proactive-suggestions": dynamic(() => import("../proactive-suggestions/ProactiveSuggestionsPreview").then((m) => m.ProactiveSuggestionsPreview), { ssr: false, loading: () => <div className="h-[600px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "autocomplete": dynamic(() => import("../autocomplete/AutocompletePreview").then((m) => m.AutocompletePreview), { ssr: false, loading: () => <div className="h-[600px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "searching-filtering": dynamic(() => import("../searching-filtering/SearchingFilteringPreview").then((m) => m.SearchingFilteringPreview), { ssr: false, loading: () => <div className="h-[640px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "icons": dynamic(() => import("../icons/IconsPreview").then((m) => m.IconsPreview), { ssr: false, loading: () => <div className="h-[600px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "suggested-prompts": dynamic(() => import("../suggested-prompts/SuggestedPromptsPreview").then((m) => m.SuggestedPromptsPreview), { ssr: false, loading: () => <div className="h-[640px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "open-input": dynamic(() => import("../open-input/OpenInputPreview").then((m) => m.OpenInputPreview), { ssr: false, loading: () => <div className="h-[600px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "initial-cta": dynamic(() => import("../initial-cta/InitialCtaPreview").then((m) => m.InitialCtaPreview), { ssr: false, loading: () => <div className="h-[560px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "disclaimer": dynamic(() => import("../disclaimer/DisclaimerPreview").then((m) => m.DisclaimerPreview), { ssr: false, loading: () => <div className="h-[640px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "nudges": dynamic(() => import("../nudges/NudgesPreview").then((m) => m.NudgesPreview), { ssr: false, loading: () => <div className="h-[640px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "templates": dynamic(() => import("../templates/TemplatesPreview").then((m) => m.TemplatesPreview), { ssr: false, loading: () => <div className="h-[680px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "example-gallery": dynamic(() => import("../example-gallery/ExampleGalleryPreview").then((m) => m.ExampleGalleryPreview), { ssr: false, loading: () => <div className="h-[720px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "color": dynamic(() => import("../color/ColorPreview").then((m) => m.ColorPreview), { ssr: false, loading: () => <div className="h-[640px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "iconography": dynamic(() => import("../iconography/IconographyPreview").then((m) => m.IconographyPreview), { ssr: false, loading: () => <div className="h-[680px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "personality": dynamic(() => import("../personality/PersonalityPreview").then((m) => m.PersonalityPreview), { ssr: false, loading: () => <div className="h-[640px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "name": dynamic(() => import("../name/NamePreview").then((m) => m.NamePreview), { ssr: false, loading: () => <div className="h-[640px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "avatar": dynamic(() => import("../avatar/AvatarPreview").then((m) => m.AvatarPreview), { ssr: false, loading: () => <div className="h-[620px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "caveat": dynamic(() => import("../caveat/CaveatPreview").then((m) => m.CaveatPreview), { ssr: false, loading: () => <div className="h-[640px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
  "consent": dynamic(() => import("../consent/ConsentPreview").then((m) => m.ConsentPreview), { ssr: false, loading: () => <div className="h-[820px] rounded-[20px] border border-[var(--edge-2)] bg-white" /> }),
};

export function PatternPreview({ id, name, preview }: { id: string; name: string; preview: AuthoredPreview | RefPreview }) {
  if (V3_SPECS[id]) return <V3 name={name} spec={V3_SPECS[id]} />;
  // a general pattern with a live component (live.ts) shows it in place of the draft's renderer
  const Live = preview.type === "ref" && LIVE_PREVIEWS[id]?.kit === 0 ? LIVE[id] : undefined;
  if (Live) return LIVE_PREVIEWS[id]?.m3 ? <GeneralLive Live={Live} name={name} /> : <Live name={name} />;
  if (preview.type === "ref") return <RefView id={id} name={name} p={preview} />;
  return <AuthoredView id={id} name={name} p={preview} />;
}

// a general pattern's live component marked m3 (live.ts) gets the same shadcn / Material switch
// as the agentic patterns, since its draft has no kits of its own
const GENERAL_KITS = ["shadcn", "Material"] as const;
function GeneralLive({ Live, name }: { Live: ComponentType<{ name: string }>; name: string }) {
  const [kit, setKit] = useState(0);
  return (
    <div className="flex flex-col gap-[20px]">
      <div role="tablist" aria-label="Component kit" className="flex w-fit gap-[2px] rounded-full border border-[var(--edge-2)] bg-[var(--panel)] p-[3px]">
        {GENERAL_KITS.map((x, i) => <button key={x} type="button" role="tab" aria-selected={kit === i} className={seg} onClick={() => setKit(i)}>{x}</button>)}
      </div>
      <StageKitContext.Provider value={kit === 1 ? "m3" : "shadcn"}><Live name={name} /></StageKitContext.Provider>
    </div>
  );
}

function RefView({ name, p }: { id: string; name: string; p: RefPreview }) {
  const [i, setI] = useState(p.default);
  const t = p.templates[i] ?? p.templates[0];
  return (
    <div className="flex flex-col gap-[20px]">
      {p.templates.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-[20px] gap-y-[8px] border-b border-[var(--edge)]">
          <span className={`${label} pb-[12px]`}>{p.channelLabel}</span>
          <div role="tablist" aria-label={p.channelLabel} className="flex flex-wrap gap-[20px]">
            {p.templates.map((x, k) => <button key={x.label} type="button" role="tab" aria-selected={i === k} className={tab} onClick={() => setI(k)}>{x.label}</button>)}
          </div>
        </div>
      )}
      <Frame src={`/hax/v6/patterns/ref/preview.html?${t?.params ?? p.params}`} title={`${name} preview${t ? `: ${t.label}` : ""}`} />
    </div>
  );
}

function AuthoredView({ id, name, p }: { id: string; name: string; p: AuthoredPreview }) {
  const [k0, c0, d0] = p.default.split("-");
  const [kit, setKit] = useState(+k0 || 0);
  const [ch, setCh] = useState(+c0 || 0);
  const [dt, setDt] = useState(d0 === "x" ? 0 : +d0 || 0);
  const details = p.details[ch];
  const key = `${kit}-${ch}-${details ? Math.min(dt, details.options.length - 1) : "x"}`;
  const src = `/hax/v6/patterns/authored/${id}/${p.states.includes(key) ? key : p.default}.html`;
  // the live component draws its own kit; a pattern marked m3 (live.ts) also draws in Material 3,
  // with the same layout, when Material is chosen (StageKitContext, LiveStage)
  const live = LIVE_PREVIEWS[id];
  const material = /material/i.test(p.kits[kit] ?? "");
  const Live = live && (live.kit === kit || (live.m3 && material)) ? LIVE[id] : undefined;
  if (Live) return (
    <div className="flex flex-col gap-[20px]">
      {p.kits.length > 1 && (
        <div role="tablist" aria-label="Component kit" className="flex w-fit gap-[2px] rounded-full border border-[var(--edge-2)] bg-[var(--panel)] p-[3px]">
          {p.kits.map((x, i) => <button key={x} type="button" role="tab" aria-selected={kit === i} className={seg} onClick={() => setKit(i)}>{x}</button>)}
        </div>
      )}
      <StageKitContext.Provider value={material ? "m3" : "shadcn"}><Live name={name} /></StageKitContext.Provider>
    </div>
  );
  return (
    <div className="flex flex-col gap-[20px]">
      {p.kits.length > 1 && (
        <div role="tablist" aria-label="Component kit" className="flex w-fit gap-[2px] rounded-full border border-[var(--edge-2)] bg-[var(--panel)] p-[3px]">
          {p.kits.map((x, i) => <button key={x} type="button" role="tab" aria-selected={kit === i} className={seg} onClick={() => setKit(i)}>{x}</button>)}
        </div>
      )}
      {p.channels.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-[20px] gap-y-[8px] border-b border-[var(--edge)]">
          <span className={`${label} pb-[12px]`}>{p.channelLabel}</span>
          <div role="tablist" aria-label={p.channelLabel} className="flex flex-wrap gap-[20px]">
            {p.channels.map((x, i) => <button key={x} type="button" role="tab" aria-selected={ch === i} className={tab} onClick={() => { setCh(i); setDt(0); }}>{x}</button>)}
          </div>
        </div>
      )}
      {details && (
        <div className="flex flex-col gap-[10px]">
          <span className={label}>{details.label}</span>
          <div className="flex flex-wrap gap-[8px]">
            {details.options.map((x, i) => <button key={x} type="button" aria-pressed={Math.min(dt, details.options.length - 1) === i} className={chip} onClick={() => setDt(i)}>{x}</button>)}
          </div>
        </div>
      )}
      <Frame src={src} title={`${name} preview`} />
    </div>
  );
}
