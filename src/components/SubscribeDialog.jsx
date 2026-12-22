import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Check } from "lucide-react";
import { subscribe } from "@/services/statusService";

export default function SubscribeDialog() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [state, setState] = useState("idle"); // "idle" | "saving" | "done" | "error"

  // Reset the form whenever the popup closes
  function handleOpenChange(isOpen) {
    setOpen(isOpen);
    if (!isOpen) {
      setEmail("");
      setState("idle");
    }
  }

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser reloading the page
    setState("saving");

    try {
      await subscribe(email);
      setState("done");
    } catch {
      setState("error");
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Trigger asChild>
        <button
          type="button"
          className="rounded-md bg-primary px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-primary-darker"
        >
          Subscribe
        </button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-black/40" />

        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-line bg-surface p-6 shadow-card">
          {state === "done" ? (
            /* Success screen */
            <div className="flex flex-col items-center py-6 text-center">
              <div className="grid h-20 w-20 place-items-center rounded-full border-4 border-ok-line bg-ok-soft">
                <Check className="h-10 w-10 text-ok-dot" strokeWidth={3} aria-hidden="true" />
              </div>

              <Dialog.Title className="mt-6 text-lg font-semibold text-primary-darker">You’re subscribed</Dialog.Title>
              <Dialog.Description className="mt-2 text-sm text-ink-muted">
                We’ll email <span className="font-medium text-ink">{email.trim().toLowerCase()}</span> whenever there is an update for an API status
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
            /* Form */
            <>
              <Dialog.Title className="text-lg font-semibold text-primary-darker">Subscribe to updates</Dialog.Title>
              <Dialog.Description className="mt-1 text-sm text-ink-muted">
                Get an email whenever there is an update for an API status.
              </Dialog.Description>

              <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-4">
                <label className="flex flex-col gap-1.5 text-sm font-medium text-ink">
                  Email address
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="you@company.com"
                    className="rounded-md border border-line bg-surface px-3 py-2 text-sm font-normal text-ink outline-none focus:border-primary focus:ring-1 focus:ring-primary"
                  />
                </label>

                {state === "error" && (
                  <p className="text-sm text-bad">Something went wrong. Please try again.</p>
                )}

                <div className="flex justify-end gap-2">
                  <Dialog.Close asChild>
                    <button type="button" className="rounded-md px-4 py-2 text-sm font-medium text-ink-muted hover:text-ink">
                      Cancel
                    </button>
                  </Dialog.Close>
                  <button
                    type="submit"
                    disabled={state === "saving"}
                    className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-primary-darker disabled:opacity-60"
                  >
                    {state === "saving" ? "Saving…" : "Subscribe"}
                  </button>
                </div>
              </form>
            </>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}