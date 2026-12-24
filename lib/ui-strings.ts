// The words the site's own code writes, in every language the site serves.
//
// Page copy lives in content/*.json. Everything else a component renders
// (control labels, states, errors, aria-labels) comes from here by key, so a
// language never carries a half-translated control. A client component never
// imports lib/site-config: the page passes uiStringsFor(language) as props.

export type UiStrings = typeof en;

const en = {
  language: "en",

  // Site chrome
  menu: "Menu",
  menuClose: "Close",
  skipToContent: "Skip to content",

  // Strip tool (home)
  stripTitle: "AI Label Remover",
  stripIntro:
    "Drop an image or video and remove the AI-generation metadata that platforms read — C2PA credentials, EXIF, XMP, IPTC and comment tags — without uploading it. The file never leaves your browser.",
  chooseFile: "Choose file",
  dropHint: "Drop your file here, or choose it — it stays on this device",
  remove: "Remove AI labels",
  notReadyHint: "Choose a file first",
  working: "Reading the file…",
  resultTitle: "Cleaned file ready",
  download: "Download cleaned file",
  removedSuffix: "metadata blocks removed",
  keptNote: "Colour and pixels untouched — only metadata blocks were cut.",
  errorTitle: "Could not process this file",
  chooseAnother: "Choose another file",
  trySample: "Try a labeled sample",
  sampleNote: "Sample generated for demonstration — it runs locally, in your browser.",
  sampleOutput:
    "Sample result: labeled-photo.jpg — C2PA verdict: labeled; the remover cuts 4 metadata blocks, pixels untouched.",
  reset: "Start over",

  // Scan tool (C2PA checker)
  scan: "Check the file",
  scanWorking: "Scanning for content credentials…",
  verdictClean: "No C2PA content credentials found",
  verdictCleanDetail:
    "This file carries no C2PA manifest. Other metadata blocks are listed below in case a platform reads them.",
  verdictLabeled: "AI provenance metadata found",
  verdictLabeledDetail:
    "This file carries provenance metadata a platform may read as an AI label. To remove it, use the label remover.",
  verdictError: "Could not read this file",
  goToRemover: "Open the label remover",
  checkerLink: "Open the C2PA checker",
  scanTitle: "C2PA Checker",
  zoomLabel: "Zoom",

  // Blocks table
  colBlock: "Block",
  colKind: "Kind",
  colSize: "Size",
  colAction: "Removed?",
  yes: "Removed",
  no: "Kept",

  // Contact form
  nameLabel: "Name",
  namePlaceholder: "Your name (optional)",
  emailLabel: "Email",
  emailPlaceholder: "you@example.com",
  messageLabel: "Message",
  messagePlaceholder: "What can we help you with?",
  send: "Send message",
  sending: "Sending…",
  sendSuccess: "Thanks — your message was stored and we will reply by email.",
  sendError: "Something went wrong. Please try again, or write to us later.",

  // Shared
  backHome: "Back to the tool",
  required: "required",
};

export const defaultStrings = en;

const strings: Record<string, UiStrings> = { en };

export function uiStringsFor(language?: string): UiStrings {
  return (language && strings[language]) || en;
}

export function stringsFor(language?: string): UiStrings {
  return uiStringsFor(language);
}
