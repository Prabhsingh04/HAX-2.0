"use client";
import { forwardRef } from "react";
import {
  Activity as LActivity,
  ArrowDown as LArrowDown,
  ArrowRight as LArrowRight,
  ArrowUp as LArrowUp,
  Bot as LBot,
  Brain as LBrain,
  CalendarDays as LCalendarDays,
  Check as LCheck,
  ChevronDown as LChevronDown,
  ChevronLeft as LChevronLeft,
  ChevronRight as LChevronRight,
  ChevronUp as LChevronUp,
  CircleAlert as LCircleAlert,
  CircleCheck as LCircleCheck,
  CircleDashed as LCircleDashed,
  CircleHelp as LCircleHelp,
  CircleX as LCircleX,
  Clock as LClock,
  Download as LDownload,
  Eye as LEye,
  FileCode as LFileCode,
  FileDiff as LFileDiff,
  FileSearch as LFileSearch,
  FileWarning as LFileWarning,
  Flag as LFlag,
  FlaskConical as LFlaskConical,
  KeyRound as LKeyRound,
  LayoutDashboard as LLayoutDashboard,
  Lightbulb as LLightbulb,
  Link2 as LLink2,
  ListTodo as LListTodo,
  LoaderCircle as LLoaderCircle,
  Lock as LLock,
  MapPin as LMapPin,
  MessageSquare as LMessageSquare,
  MessageSquareReply as LMessageSquareReply,
  MoreHorizontal as LMoreHorizontal,
  Pause as LPause,
  Pencil as LPencil,
  PencilLine as LPencilLine,
  Play as LPlay,
  Redo2 as LRedo2,
  RefreshCw as LRefreshCw,
  RotateCcw as LRotateCcw,
  Router as LRouter,
  ScrollText as LScrollText,
  SendHorizontal as LSendHorizontal,
  ShieldAlert as LShieldAlert,
  ShieldCheck as LShieldCheck,
  Shrink as LShrink,
  SkipForward as LSkipForward,
  ThumbsDown as LThumbsDown,
  ThumbsUp as LThumbsUp,
  Trash2 as LTrash2,
  TriangleAlert as LTriangleAlert,
  Users as LUsers,
  WifiOff as LWifiOff,
  FileText as LFileText,
  GitPullRequest as LGitPullRequest,
  Globe as LGlobe,
  Hand as LHand,
  Search as LSearch,
  Sparkle as LSparkle,
  Square as LSquare,
  Terminal as LTerminal,
  Zap as LZap,
  X as LX,
  Plus as LPlus,
  Settings as LSettings,
  EyeOff as LEyeOff,
  Split as LSplit,
  Ban as LBan,
  UserRound as LUserRound,
  Mic as LMic,
  MicOff as LMicOff,
  AudioLines as LAudioLines,
  Image as LImage,
  Paperclip as LPaperclip,
  SlidersHorizontal as LSlidersHorizontal,
  Palette as LPalette,
  Plug as LPlug,
  Folder as LFolder,
  BookOpen as LBookOpen,
  Wrench as LWrench,
  Telescope as LTelescope,
  Mail as LMail,
  HardDrive as LHardDrive,
  Scan as LScan,
  AppWindow as LAppWindow,
  Keyboard as LKeyboard,
  Quote as LQuote,
  Copy as LCopy,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";
import { useDS } from "@/components/hax/v6/vendor/components/hax/v1/library/kit/ds";
import { SYM, type SymName } from "@/components/hax/v6/vendor/components/hax/v1/library/kit/ds-shared";
import { cn } from "@/lib/utils";

// The live pattern components import their icons from here instead of lucide-react, so one
// component draws in either design system. In shadcn/ui each is the Lucide icon itself; in
// Material 3 it is Google's Material Symbol for the same idea (SYM in ds-shared.ts). The symbol
// is drawn inside the same 24 × 24 <svg> box Lucide uses, so every size rule that reaches it
// (size-4 on the icon, [&_svg]:size-4 on a button or badge) holds in both systems. A filled
// Lucide icon (fill-current) is the filled symbol.
export type { LucideIcon, LucideProps };

function MaterialSymbol({ name, className, size = 24, fill, style, strokeWidth: _w, absoluteStrokeWidth: _a, color, ...rest }: LucideProps & { name: string }) {
  const filled = /(^|\s)fill-current(\s|$)/.test(className ?? "") || (!!fill && fill !== "none");
  return (
    <svg xmlns="http://www.w3.org/2000/svg" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" {...rest} data-symbol={name} className={cn("v6-sym", className)} style={{ color, ...style }}>
      <text x="12" y="12" textAnchor="middle" dominantBaseline="central" fontFamily="'Material Symbols Outlined'" fontSize="24" fill="currentColor"
        style={{ fontVariationSettings: `'FILL' ${filled ? 1 : 0}, 'wght' 400, 'GRAD' 0, 'opsz' 24` }}>{name}</text>
    </svg>
  );
}

function icon(name: SymName, Lu: LucideIcon): LucideIcon {
  const I = forwardRef<SVGSVGElement, LucideProps>(function Icon(props, ref) {
    const ds = useDS();
    return ds === "m3" ? <MaterialSymbol ref={ref} {...props} name={SYM[name]} /> : <Lu ref={ref} {...props} />;
  });
  I.displayName = name;
  return I as LucideIcon;
}

export const Activity = icon("Activity", LActivity);
export const ArrowDown = icon("ArrowDown", LArrowDown);
export const ArrowRight = icon("ArrowRight", LArrowRight);
export const ArrowUp = icon("ArrowUp", LArrowUp);
export const Bot = icon("Bot", LBot);
export const Brain = icon("Brain", LBrain);
export const CalendarDays = icon("CalendarDays", LCalendarDays);
export const Check = icon("Check", LCheck);
export const ChevronDown = icon("ChevronDown", LChevronDown);
export const ChevronLeft = icon("ChevronLeft", LChevronLeft);
export const ChevronRight = icon("ChevronRight", LChevronRight);
export const ChevronUp = icon("ChevronUp", LChevronUp);
export const CircleAlert = icon("CircleAlert", LCircleAlert);
export const CircleCheck = icon("CircleCheck", LCircleCheck);
export const CircleDashed = icon("CircleDashed", LCircleDashed);
export const CircleHelp = icon("CircleHelp", LCircleHelp);
export const CircleX = icon("CircleX", LCircleX);
export const Clock = icon("Clock", LClock);
export const Download = icon("Download", LDownload);
export const Eye = icon("Eye", LEye);
export const FileCode = icon("FileCode", LFileCode);
export const FileDiff = icon("FileDiff", LFileDiff);
export const FileSearch = icon("FileSearch", LFileSearch);
export const FileWarning = icon("FileWarning", LFileWarning);
export const Flag = icon("Flag", LFlag);
export const FlaskConical = icon("FlaskConical", LFlaskConical);
export const KeyRound = icon("KeyRound", LKeyRound);
export const LayoutDashboard = icon("LayoutDashboard", LLayoutDashboard);
export const Lightbulb = icon("Lightbulb", LLightbulb);
export const Link2 = icon("Link2", LLink2);
export const ListTodo = icon("ListTodo", LListTodo);
export const LoaderCircle = icon("LoaderCircle", LLoaderCircle);
export const Lock = icon("Lock", LLock);
export const MapPin = icon("MapPin", LMapPin);
export const MessageSquare = icon("MessageSquare", LMessageSquare);
export const MessageSquareReply = icon("MessageSquareReply", LMessageSquareReply);
export const MoreHorizontal = icon("MoreHorizontal", LMoreHorizontal);
export const Pause = icon("Pause", LPause);
export const Pencil = icon("Pencil", LPencil);
export const PencilLine = icon("PencilLine", LPencilLine);
export const Play = icon("Play", LPlay);
export const Redo2 = icon("Redo2", LRedo2);
export const RefreshCw = icon("RefreshCw", LRefreshCw);
export const RotateCcw = icon("RotateCcw", LRotateCcw);
export const Router = icon("Router", LRouter);
export const ScrollText = icon("ScrollText", LScrollText);
export const SendHorizontal = icon("SendHorizontal", LSendHorizontal);
export const ShieldAlert = icon("ShieldAlert", LShieldAlert);
export const ShieldCheck = icon("ShieldCheck", LShieldCheck);
export const Shrink = icon("Shrink", LShrink);
export const SkipForward = icon("SkipForward", LSkipForward);
export const ThumbsDown = icon("ThumbsDown", LThumbsDown);
export const ThumbsUp = icon("ThumbsUp", LThumbsUp);
export const Trash2 = icon("Trash2", LTrash2);
export const TriangleAlert = icon("TriangleAlert", LTriangleAlert);
export const Users = icon("Users", LUsers);
export const WifiOff = icon("WifiOff", LWifiOff);
export const FileText = icon("FileText", LFileText);
export const Globe = icon("Globe", LGlobe);
export const GitPullRequest = icon("GitPullRequest", LGitPullRequest);
export const Hand = icon("Hand", LHand);
export const Search = icon("Search", LSearch);
export const Sparkle = icon("Sparkle", LSparkle);
export const Square = icon("Square", LSquare);
export const Terminal = icon("Terminal", LTerminal);
export const Zap = icon("Zap", LZap);
export const X = icon("X", LX);
export const Plus = icon("Plus", LPlus);
export const Settings = icon("Settings", LSettings);
export const EyeOff = icon("EyeOff", LEyeOff);
export const Split = icon("Split", LSplit);
export const Ban = icon("Ban", LBan);
export const UserRound = icon("UserRound", LUserRound);
export const Mic = icon("Mic", LMic);
export const MicOff = icon("MicOff", LMicOff);
export const AudioLines = icon("AudioLines", LAudioLines);
export const ImageIcon = icon("Image", LImage);
export const Paperclip = icon("Paperclip", LPaperclip);
export const Scan = icon("Scan", LScan);
export const AppWindow = icon("AppWindow", LAppWindow);
export const Keyboard = icon("Keyboard", LKeyboard);
export const Quote = icon("Quote", LQuote);
export const Copy = icon("Copy", LCopy);
export const SlidersHorizontal = icon("SlidersHorizontal", LSlidersHorizontal);
export const Palette = icon("Palette", LPalette);
export const Plug = icon("Plug", LPlug);
export const Folder = icon("Folder", LFolder);
export const BookOpen = icon("BookOpen", LBookOpen);
export const Wrench = icon("Wrench", LWrench);
export const Telescope = icon("Telescope", LTelescope);
export const Mail = icon("Mail", LMail);
export const HardDrive = icon("HardDrive", LHardDrive);
