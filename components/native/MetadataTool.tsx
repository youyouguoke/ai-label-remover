"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { capabilityRunners } from "@/lib/capabilities";
import { buildLabeledJpeg } from "@/lib/labeledSample";
import type { CapabilityResult } from "@/lib/capability-runtime";
import { Dropzone, PrimaryAction, ToolFrame } from "@/components/Layout";
import type { UiStrings } from "@/lib/ui-strings";
import { MetadataReport } from "./MetadataReport";

type Status = "idle" | "working" | "success" | "error";

type Props = {
  mode: "strip" | "inspect";
  id: string;
  strings: UiStrings;
  sampleHref?: string;
};

const ACCEPT = "image/jpeg,image/png,image/webp";

export function MetadataTool({ mode, id, strings, sampleHref }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<CapabilityResult | null>(null);
  const [error, setError] = useState<string>("");
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [dragOver, setDragOver] = useState(false);
  const [viaSample, setViaSample] = useState(false);
  const [example, setExample] = useState<CapabilityResult | null>(null);
  const previewUrl = useRef<string | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  const revoke = useCallback(() => {
    if (previewUrl.current) {
      URL.revokeObjectURL(previewUrl.current);
      previewUrl.current = null;
    }
  }, []);

  useEffect(() => revoke, [revoke]);

  const selectFile = useCallback(
    (next: File) => {
      revoke();
      setFile(next);
      setStatus("idle");
      setResult(null);
      setError("");
      setZoom(1);
      setOffset({ x: 0, y: 0 });
      setViaSample(false);
      if (next.type.startsWith("image/")) {
        previewUrl.current = URL.createObjectURL(next);
        setPreviewTick((t) => t + 1);
      }
    },
    [revoke],
  );
  const [, setPreviewTick] = useState(0);

  const run = useCallback(async (target?: File) => {
    const source = target ?? file;
    if (!source || status === "working") return;
    setStatus("working");
    setError("");
    try {
      const runner = capabilityRunners[mode === "strip" ? "strip-labels" : "c2pa-scan"];
      const res = await runner(
        { file: source },
        { params: { mode: mode === "inspect" ? "inspect" : "strip" } },
      );
      if (res.status === "success") {
        setResult(res);
        setStatus("success");
        if (typeof document !== "undefined") {
          document.getElementById(`${id}-result`)?.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      } else {
        setError(res.message || strings.errorTitle);
        setStatus("error");
      }
    } catch {
      setError(strings.errorTitle);
      setStatus("error");
    }
  }, [file, id, mode, status, strings.errorTitle]);
  const reset = useCallback(() => {
    revoke();
    setFile(null);
    setResult(null);
    setStatus("idle");
    setError("");
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  }, [revoke]);

  const loadSample = useCallback(async () => {
    if (!sampleHref) return;
    let sampleFile: File | null = null;
    try {
      const res = await fetch(sampleHref);
      if (res.ok) {
        const blob = await res.blob();
        const head = new Uint8Array(await blob.slice(0, 2).arrayBuffer());
        if (head.length === 2 && head[0] === 0xff && head[1] === 0xd8) {
          sampleFile = new File([blob], "labeled-photo.jpg", { type: "image/jpeg" });
        }
      }
    } catch {
      sampleFile = null;
    }
    if (!sampleFile) {
      // The sample asset is not served (or is not a usable JPEG): build the
      // same labeled image in code so the tool still demonstrates its result.
      sampleFile = new File([buildLabeledJpeg()], "labeled-photo.jpg", { type: "image/jpeg" });
    }
    selectFile(sampleFile);
    setViaSample(true);
    await run(sampleFile);
  }, [sampleHref, selectFile, run]);

  const ready = Boolean(file) && status !== "working";
  const labeled =
    result != null &&
    /c2pa/i.test(JSON.stringify(result.table ?? "") + (result.message ?? "") + (result.detail ?? ""));
  const exampleLabeled =
    example != null &&
    /c2pa/i.test(JSON.stringify(example.table ?? "") + (example.message ?? "") + (example.detail ?? ""));

  const capability = mode === "strip" ? "strip-labels" : "c2pa-scan";

  // Idle example: run the tool once on the built-in labelled sample so the
  // page shows a real result before the visitor uploads anything. No download
  // link is shown — the visitor's own run produces their own file.
  const exampleUrl = useRef<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    const runner = capabilityRunners[mode === "strip" ? "strip-labels" : "c2pa-scan"];
    const source = new File([buildLabeledJpeg()], "labeled-photo.jpg", { type: "image/jpeg" });
    runner({ file: source }, { params: { mode: mode === "inspect" ? "inspect" : "strip" } })
      .then((res) => {
        if (cancelled) return;
        if (res.status === "success") {
          exampleUrl.current = res.file?.url ?? null;
          setExample(res);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
      if (exampleUrl.current) {
        URL.revokeObjectURL(exampleUrl.current);
        exampleUrl.current = null;
      }
    };
  }, [mode]);
  return (
    <div data-capability={capability} data-operation={capability}>
      <ToolFrame
      id={id}
      label={mode === "strip" ? strings.stripTitle : strings.scanTitle}
      state={status === "idle" ? "idle" : status === "working" ? "working" : status === "error" ? "error" : "success"}
      input={
        <div
          className={`tool-input${dragOver ? " is-over" : ""}`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const dropped = e.dataTransfer.files?.[0];
            if (dropped) selectFile(dropped);
          }}
        >
          <Dropzone over={dragOver}>
            <p className="tool-drop-hint">{file ? file.name : strings.dropHint}</p>
            <label className="ss-file ss-secondary">
              {strings.chooseFile}
              <input
                type="file"
                accept={ACCEPT}
                className="ss-file-input"
                onChange={(e) => {
                  const chosen = e.target.files?.[0];
                  if (chosen) selectFile(chosen);
                }}
              />
            </label>
          </Dropzone>
          {file && previewUrl.current ? (
            <figure className="tool-preview" aria-label={file.name}>
              <div
                className="preview-viewport"
                onPointerDown={(e) => {
                  drag.current = { x: e.clientX - offset.x, y: e.clientY - offset.y };
                  (e.target as HTMLElement).setPointerCapture(e.pointerId);
                }}
                onPointerMove={(e) => {
                  if (!drag.current) return;
                  setOffset({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y });
                }}
                onPointerUp={() => {
                  drag.current = null;
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={previewUrl.current}
                  src={previewUrl.current}
                  alt={file.name}
                  style={{ transform: `translate(${offset.x}px, ${offset.y}px) scale(${zoom})` }}
                />
              </div>
              <div className="preview-zoom">
                <label htmlFor={`${id}-zoom`}>{strings.zoomLabel}</label>
                <input
                  id={`${id}-zoom`}
                  type="range"
                  min={1}
                  max={3}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                />
                <output htmlFor={`${id}-zoom`}>{zoom.toFixed(1)}×</output>
              </div>
            </figure>
          ) : null}
          {status === "working" ? (
            <div className="tool-working" aria-busy="true" aria-live="polite">
              <div
                className="tool-progress"
                role="progressbar"
                aria-label={mode === "strip" ? strings.working : strings.scanWorking}
              >
                <div className="tool-progress-fill" />
              </div>
              <p>{mode === "strip" ? strings.working : strings.scanWorking}</p>
            </div>
          ) : null}
          {status === "error" ? (
            <p className="ss-error" role="alert">{error}</p>
          ) : null}
          <PrimaryAction
            onClick={() => void run()}
            aria-disabled={!ready}
            hint={strings.notReadyHint}
            aria-busy={status === "working"}
          >
            {status === "working"
              ? mode === "strip" ? strings.working : strings.scanWorking
              : mode === "strip" ? strings.remove : strings.scan}
          </PrimaryAction>
          {sampleHref ? (
            <p className="tool-sample-row" data-product-demo="public-sample">
              <button type="button" className="ss-secondary tool-sample" data-shipsite-sample data-demo-sample onClick={loadSample}>
                {strings.trySample}
              </button>
              <small>{strings.sampleNote}</small>
            </p>
          ) : null}
        </div>
      }
      result={
        <>
        {status === "success" && result ? (
          <div id={`${id}-result`} className="tool-result" data-tool-output="" data-shipsite-result="" data-demo-result={viaSample ? "true" : undefined}>
            {mode === "strip" ? (
              <>
                <h3 className="tool-verdict">{strings.resultTitle}</h3>
                {result.file ? (
                  <a className="ss-primary ss-download" href={result.file.url} download={result.file.name}>
                    {strings.download}
                  </a>
                ) : null}
                <p className="tool-note">
                  {`${(result.table?.rows ?? []).length} ${strings.removedSuffix}`}{" "}
                  — {strings.keptNote}
                </p>
                <p className="tool-next">
                  <a href="/c2pa-checker/">{strings.checkerLink}</a>
                </p>
              </>
            ) : (
              <>
                <h3 className="tool-verdict" data-verdict={labeled ? "labeled" : "clean"}>
                  {labeled ? strings.verdictLabeled : strings.verdictClean}
                </h3>
                <p className="tool-note">{labeled ? strings.verdictLabeledDetail : strings.verdictCleanDetail}</p>
                {labeled ? (
                  <p className="tool-next">
                    <a href="/">{strings.goToRemover}</a>
                  </p>
                ) : null}
              </>
            )}
            {result.table ? <MetadataReport table={result.table} /> : null}
            <p className="tool-reset-row">
              <button type="button" className="ss-secondary" onClick={reset}>{strings.reset}</button>
            </p>
          </div>
        ) : null}
        {status === "idle" && !file && example ? (
          <div id={`${id}-result`} className="tool-result tool-example" data-tool-output="" data-shipsite-result="" data-demo-result="true">
            {mode === "strip" ? (
              <>
                <h3 className="tool-verdict">{strings.resultTitle}</h3>
                <p className="tool-note">
                  {`${(example.table?.rows ?? []).length} ${strings.removedSuffix}`}&nbsp;— {strings.keptNote}
                </p>
              </>
            ) : (
              <>
                <h3 className="tool-verdict" data-verdict={exampleLabeled ? "labeled" : "clean"}>
                  {exampleLabeled ? strings.verdictLabeled : strings.verdictClean}
                </h3>
                <p className="tool-note">{exampleLabeled ? strings.verdictLabeledDetail : strings.verdictCleanDetail}</p>
              </>
            )}
            {example.table ? <MetadataReport table={example.table} /> : null}
            <p className="tool-note">{strings.sampleNote}</p>
          </div>
        ) : null}
        </>
      }
    />
    </div>
  );
}
