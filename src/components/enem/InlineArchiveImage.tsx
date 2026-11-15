import { useRef } from "react";

export type ArchivePage = { page: number; image: string; width: number; height: number };
export type ArchiveRegion = { x: number; y: number; width: number; height: number };

export function InlineArchiveImage({
  page,
  label,
  region,
}: {
  page: ArchivePage;
  label: string;
  region?: ArchiveRegion;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const thumbnail = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button
        ref={thumbnail}
        type="button"
        aria-label={`Ampliar ${label}`}
        aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}
        className="relative block w-full overflow-hidden rounded-lg border bg-white"
        style={
          region
            ? { aspectRatio: `${page.width * region.width} / ${page.height * region.height}` }
            : undefined
        }
      >
        <img
          src={page.image}
          width={page.width}
          height={page.height}
          decoding="async"
          loading="lazy"
          alt={label}
          className={region ? "absolute h-auto max-w-none" : "block h-auto w-full"}
          style={
            region
              ? {
                  width: `${100 / region.width}%`,
                  left: `${(-100 * region.x) / region.width}%`,
                  top: `${(-100 * region.y) / region.height}%`,
                }
              : undefined
          }
        />
      </button>
      <dialog
        ref={dialog}
        aria-label={`Visualização ampliada: ${label}`}
        onClose={() => thumbnail.current?.focus()}
        className="m-auto max-h-[95dvh] w-[min(96vw,70rem)] max-w-none overflow-auto rounded-xl border bg-white text-black shadow-xl backdrop:bg-black/60"
      >
        <div className="sticky top-0 z-10 flex justify-end border-b bg-white px-3 py-2">
          <button
            type="button"
            className="enem-button enem-button-secondary"
            onClick={() => dialog.current?.close()}
          >
            Fechar imagem
          </button>
        </div>
        <img
          src={page.image}
          width={page.width}
          height={page.height}
          alt={label}
          loading="lazy"
          decoding="async"
          className="mx-auto block h-auto w-[max(100%,48rem)] max-w-none"
        />
      </dialog>
    </>
  );
}
