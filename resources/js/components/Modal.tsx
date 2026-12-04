import { useEffect, useId, useRef } from 'react';
import type { ReactNode } from 'react';

interface ModalProps {
    open: boolean;
    onClose: () => void;
    title: string;
    subtitle?: string;
    maxWidthClass?: string;
    children: ReactNode;
}

export default function Modal({ open, onClose, title, subtitle, maxWidthClass = 'max-w-lg', children }: ModalProps) {
    const dialogRef = useRef<HTMLDialogElement | null>(null);
    const titleId = useId();
    const pressedOutsideRef = useRef(false);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) {
            return;
        }

        if (open && !dialog.open) {
            dialog.showModal();
        } else if (!open && dialog.open) {
            dialog.close();
        }
    }, [open]);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog || 'closedBy' in HTMLDialogElement.prototype) {
            return;
        }

        const isOutside = (event: PointerEvent) => {
            const rect = dialog.getBoundingClientRect();
            return (
                event.clientX < rect.left ||
                event.clientX > rect.right ||
                event.clientY < rect.top ||
                event.clientY > rect.bottom
            );
        };

        const handlePointerDown = (event: PointerEvent) => {
            pressedOutsideRef.current = isOutside(event);
        };

        const handlePointerUp = (event: PointerEvent) => {
            if (pressedOutsideRef.current && isOutside(event)) {
                dialog.close();
            }
            pressedOutsideRef.current = false;
        };

        dialog.addEventListener('pointerdown', handlePointerDown);
        dialog.addEventListener('pointerup', handlePointerUp);

        return () => {
            dialog.removeEventListener('pointerdown', handlePointerDown);
            dialog.removeEventListener('pointerup', handlePointerUp);
        };
    }, []);

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby={titleId}
            closedby="any"
            onClose={() => {
                if (dialogRef.current) {
                    dialogRef.current.returnValue = '';
                }
                onClose();
            }}
            className={`m-auto w-[calc(100%-2rem)] ${maxWidthClass} rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl`}
        >
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-6 py-4 no-print">
                <div className="min-w-0">
                    <h1 id={titleId} className="text-lg font-semibold tracking-tight text-slate-900">
                        {title}
                    </h1>
                    {subtitle && <p className="mt-0.5 text-sm text-slate-500">{subtitle}</p>}
                </div>
                <button
                    type="button"
                    onClick={() => dialogRef.current?.close()}
                    aria-label="Close dialog"
                    className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                >
                    <svg className="block size-5" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M6.28 5.22a.75.75 0 0 0-1.06 1.06L8.94 10l-3.72 3.72a.75.75 0 1 0 1.06 1.06L10 11.06l3.72 3.72a.75.75 0 1 0 1.06-1.06L11.06 10l3.72-3.72a.75.75 0 0 0-1.06-1.06L10 8.94 6.28 5.22Z" />
                    </svg>
                </button>
            </div>
            <div className="p-6">{children}</div>
        </dialog>
    );
}
