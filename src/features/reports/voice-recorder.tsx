"use client";
import { useTranslations } from "@/i18n/client";

import { useEffect, useRef, useState } from "react";
import { Mic, Play, Square, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";

export interface VoiceRecording {
  readonly blob: Blob | null;
  readonly evidenceId?: string;
  readonly durationSeconds: number;
  readonly url: string;
}

export function VoiceRecorder({
  value,
  onChange,
}: {
  value: VoiceRecording | null;
  onChange: (recording: VoiceRecording | null) => void;
}) {
  const t = useTranslations();
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [requestedPlaybackUrl, setRequestedPlaybackUrl] = useState<string | null>(null);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const objectUrlRef = useRef<string | null>(null);

  useEffect(() => {
    const nextObjectUrl = value?.blob ? value.url : null;
    if (objectUrlRef.current && objectUrlRef.current !== nextObjectUrl) {
      URL.revokeObjectURL(objectUrlRef.current);
    }
    objectUrlRef.current = nextObjectUrl;
  }, [value]);

  useEffect(() => () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
  }, []);

  async function start(): Promise<void> {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm")
        ? "audio/webm"
        : "";
      const recorder = new MediaRecorder(
        stream,
        mimeType ? { mimeType } : undefined,
      );
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) chunks.push(event.data);
      };
      recorder.onstop = () => {
        const elapsedMilliseconds =
          startedAtRef.current === null
            ? 0
            : performance.now() - startedAtRef.current;
        const durationSeconds = Math.min(
          300,
          Math.max(0, Math.round(elapsedMilliseconds / 1_000)),
        );
        const blob = new Blob(chunks, {
          type: recorder.mimeType || "audio/webm",
        });
        onChange({
          blob,
          durationSeconds,
          url: URL.createObjectURL(blob),
        });
        recorderRef.current = null;
        startedAtRef.current = null;
        stream.getTracks().forEach((track) => track.stop());
      };
      recorderRef.current = recorder;
      startedAtRef.current = performance.now();
      setSeconds(0);
      setRecording(true);
      recorder.start(1_000);
      timerRef.current = setInterval(() => {
        setSeconds((current) => {
          if (current >= 299) {
            recorder.stop();
            setRecording(false);
            if (timerRef.current) clearInterval(timerRef.current);
            return 300;
          }
          return current + 1;
        });
      }, 1_000);
    } catch (error: unknown) {
      const description =
        error instanceof DOMException && error.name === "NotAllowedError"
          ? t("Allow microphone access in your browser, then try again.")
          : t("The microphone could not be started. Check your device and browser settings.");
      toast.error(t("Unable to record"), { description });
    }
  }

  function stop(): void {
    recorderRef.current?.stop();
    setRecording(false);
    if (timerRef.current) clearInterval(timerRef.current);
  }

  return (
    <div className="rounded-xl border border-border bg-background p-5">
      {value ? (
        <div className="space-y-4">
          {value.blob || requestedPlaybackUrl === value.url ? (
            <audio
              className="w-full"
              controls
              autoPlay={!value.blob}
              preload={value.blob ? "metadata" : "auto"}
              src={value.url}
              onError={() =>
                toast.error(t("Recording could not be played"), {
                  description:
                    t("The saved recording is temporarily unavailable. Refresh the draft and try again."),
                })
              }
            >
              {t("Your browser does not support audio playback.")}{" "}</audio>
          ) : (
            <Button
              type="button"
              variant="outline"
              className="w-full"
              onClick={() => setRequestedPlaybackUrl(value.url)}
            >
              <Play className="size-4 fill-current" aria-hidden="true" />
              {t("Play saved recording")}{" "}</Button>
          )}
          <div className="flex items-center justify-between text-sm text-muted-foreground">
            <span>{formatDuration(value.durationSeconds)} {" "}{t("recorded")}</span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onChange(null)}
            >
              <Trash2 className="size-4" aria-hidden="true" />
              {t("Remove")}{" "}</Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col items-center py-6 text-center">
          <div className="grid size-14 place-items-center rounded-full bg-secondary text-primary">
            <Mic className="size-6" aria-hidden="true" />
          </div>
          <p className="mt-4 font-semibold">
            {recording ? t("Recording {duration}", { duration: formatDuration(seconds) }) : t("Record your report")}
          </p>
          <p className="mt-1 text-sm text-muted-foreground">
            {t("Your recording can be up to five minutes.")}{" "}</p>
          {recording ? (
            <Button className="mt-5" type="button" variant="danger" onClick={stop}>
              <Square className="size-4 fill-current" aria-hidden="true" />
              {t("Stop recording")}{" "}</Button>
          ) : (
            <Button className="mt-5" type="button" onClick={() => void start()}>
              <Mic className="size-4" aria-hidden="true" />
              {t("Start recording")}{" "}</Button>
          )}
        </div>
      )}
    </div>
  );
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  return `${minutes}:${remainder.toString().padStart(2, "0")}`;
}
