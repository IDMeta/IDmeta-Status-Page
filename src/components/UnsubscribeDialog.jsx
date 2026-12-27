import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check } from "lucide-react";
import { unsubscribe } from "@/services/statusService";

// Token from the email link: https://idmeta-api-health.vercel.app/?unsubscribe=<token>
const token = new URLSearchParams(window.location.search).get("unsubscribe");

export default function UnsubscribeDialog() {
  const [open, setOpen] = useState(Boolean(token)); // opens by itself when the link has a token
  const [state, setState] = useState("idle"); // "idle" | "saving" | "done" | "error"

  // Closing removes ?unsubscribe=… from the address bar, so a refresh doesn't reopen it
  function handleOpenChange(isOpen) {
    setOpen(isOpen);
    if (!isOpen) window.history.replaceState(null, "", window.location.pathname);
  }

  async function handleConfirm() {
    setState("saving");
    try {
      await unsubscribe(token);
      setState("done");
    } catch {
      setState("error");
    }
  }

  if (!token) return null; // normal visit: render nothing

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />

        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line bg-surface p-6 shadow-card">
          {state === "done" ? (
            /* Success screen */
            <div className="flex flex-col items-center py-6 text-center">
              <div className="grid h-20 w-20 place-items-center rounded-full border-4 border-ok-line bg-ok-soft">
                <Check className="h-10 w-10 text-ok-dot" strokeWidth={3} aria-hidden="true" />
              </div>

              <Dialog.Title className="mt-6 text-lg font-semibold text-primary-darker">You’re unsubscribed</Dialog.Title>
              <Dialog.Description className="mt-2 text-sm text-ink-muted">
                You won’t get any more IDmeta status emails.
              </Dialog.Description>

              <Dialog.Close asChild>
                <button
                  type="button"
                  autoFocus
                  className="mt-6 rounded-md bg-primary px-4 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-primary-darker"
                >
                  OK
                </button>
              </Dialog.Close>
            </div>
          ) : (
            /* Confirm screen */
            <>
              <Dialog.Title className="text-lg font-semibold text-primary-darker">Unsubscribe from status updates?</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-ink-muted">
                You’ll stop getting emails when an IDmeta verification source has an outage or recovers.
              </Dialog.Description>

              {state === "error" && (
                <p className="mt-4 text-sm text-bad">Something went wrong. Please try again.</p>
              )}

              <div className="mt-6 flex justify-end gap-2">
                <Dialog.Close asChild>
                  <button type="button" className="rounded-md px-4 py-2 text-sm font-medium text-ink-muted hover:text-ink">
                    Cancel
                  </button>
                </Dialog.Close>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={state === "saving"}
                  className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-primary-darker disabled:opacity-60"
                >
                  {state === "saving" ? "Unsubscribing…" : "Unsubscribe"}
                </button>
              </div>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
