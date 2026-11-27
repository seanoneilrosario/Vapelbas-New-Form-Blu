import { useEffect, useRef } from "react";
import SignaturePadLibrary from "signature_pad";

type Props = {
  onChange: (signature: string | null) => void;
};

export function SignaturePad({ onChange }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const padRef = useRef<SignaturePadLibrary | null>(null);
  const onChangeRef = useRef(onChange);

  // Keep the latest callback without recreating the signature pad.
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  useEffect(() => {
    const canvas = canvasRef.current;

    if (!canvas) return;

    const pad = new SignaturePadLibrary(canvas, {
      minWidth: 0.8,
      maxWidth: 2.5,
      penColor: "#111827",
      backgroundColor: "rgba(255, 255, 255, 0)",
    });

    padRef.current = pad;

    const handleEnd = () => {
      onChangeRef.current(pad.isEmpty() ? null : pad.toDataURL("image/png"));
    };

    pad.addEventListener("endStroke", handleEnd);

    // Keep the drawing canvas sharp and correctly sized.
    const resizeCanvas = () => {
      const ratio = Math.max(window.devicePixelRatio || 1, 1);
      const data = pad.isEmpty() ? null : pad.toData();
      const rect = canvas.getBoundingClientRect();

      if (!rect.width || !rect.height) return;

      canvas.width = rect.width * ratio;
      canvas.height = rect.height * ratio;

      const context = canvas.getContext("2d");

      context?.scale(ratio, ratio);

      pad.clear();

      if (data?.length) {
        pad.fromData(data);
      }
    };

    const observer = new ResizeObserver(resizeCanvas);

    observer.observe(canvas);
    resizeCanvas();

    return () => {
      observer.disconnect();
      pad.removeEventListener("endStroke", handleEnd);
      pad.off();
      padRef.current = null;
    };
  }, []);

  function clearSignature() {
    padRef.current?.clear();
    onChangeRef.current(null);
  }

  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-md border bg-white">
        <canvas
          ref={canvasRef}
          className="block h-44 w-full touch-none cursor-crosshair"
          aria-label="Digital signature area"
        />
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-muted-foreground">
          Sign using your mouse, finger or stylus.
        </p>

        <button
          type="button"
          onClick={clearSignature}
          className="rounded-md border px-3 py-2 text-sm font-medium hover:bg-muted"
        >
          Clear signature
        </button>
      </div>
    </div>
  );
}
