"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "../../i18n/provider.js";

const EVERY_MS = 150;
const MAX_SIDE = 640;

/** The back camera, reading QR codes until it is unmounted. Nothing it sees leaves the device. */
export function QrScanner({ paused, onRead }: { paused: boolean; onRead: (text: string) => void }) {
  const t = useT();
  const video = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const latest = useRef({ paused, onRead });
  latest.current = { paused, onRead };

  useEffect(() => {
    let stopped = false;
    let stream: MediaStream | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const stop = () => {
      stopped = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((track) => track.stop());
    };

    void (async () => {
      try {
        const [{ decodeQr }, camera] = await Promise.all([
          import("../../utils/qr-decode.js"),
          navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } }),
        ]);
        stream = camera;
        const element = video.current;
        if (stopped || !element) return stop();
        element.srcObject = camera;
        await element.play();
        const canvas = document.createElement("canvas");
        const context = canvas.getContext("2d", { willReadFrequently: true })!;
        const look = () => {
          if (stopped) return;
          if (!latest.current.paused && element.videoWidth > 0) {
            const scale = Math.min(1, MAX_SIDE / Math.max(element.videoWidth, element.videoHeight));
            canvas.width = Math.round(element.videoWidth * scale);
            canvas.height = Math.round(element.videoHeight * scale);
            context.drawImage(element, 0, 0, canvas.width, canvas.height);
            const text = decodeQr(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width, canvas.height);
            if (text) latest.current.onRead(text);
          }
          timer = setTimeout(look, EVERY_MS);
        };
        look();
      } catch {
        if (!stopped) setFailed(true);
        stop();
      }
    })();
    return stop;
  }, []);

  if (failed) return <p role="alert" className="p-6 text-center text-sm">{t("The camera is not available. Allow it in the browser's settings, or paste the address below.")}</p>;
  return <video ref={video} muted playsInline aria-label={t("Camera")} className="h-full w-full object-cover" />;
}
