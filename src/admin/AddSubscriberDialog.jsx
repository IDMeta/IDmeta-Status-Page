import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Field, input, btn, btnGhost } from "./AdminShared";

/** "Add Subscribers" button and its popup. Does the same as the public Subscribe button. */
export default function AddSubscriberDialog({ subscribers, onAdd }) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Start with an empty form every time the popup opens or closes
  function handleOpenChange(isOpen) {
    setOpen(isOpen);
    setEmail("");
    setError("");
  }

  async function handleSubmit(event) {
    event.preventDefault(); // stop the browser reloading the page

    const newEmail = email.trim().toLowerCase();
    if (subscribers.some((subscriber) => subscriber.email === newEmail)) {
      setError("This email is already subscribed.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      await onAdd(newEmail);
      handleOpenChange(false);
    } catch (error) {
      console.error("[admin] add subscriber failed", error);
      setError("Something went wrong. Please try again."); // keep what was typed
    }
    setSaving(false);
  }

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Trigger asChild>
        <button type="button" className={btn}>Add Subscribers</button>
      </Dialog.Trigger>

      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[rgba(11,16,51,.45)]" />
        <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(440px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-6 shadow-[0_20px_50px_rgba(11,16,51,.25)]">
          <Dialog.Title className="mb-2 text-lg font-semibold text-zinc-950">Add subscriber</Dialog.Title>
          <Dialog.Description className="mb-5 text-sm text-zinc-500">
            They will get a welcome email now, and an email whenever a status changes.
          </Dialog.Description>

          <form onSubmit={handleSubmit}>
            <Field label="Email address" htmlFor="s-email" error={error}>
              <input
                id="s-email"
                type="email"
                required
                maxLength={254}
                pattern=".+@.+\..+"
                title="Enter a full email address, like you@company.com"
                placeholder="you@company.com"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError("");
                }}
                aria-invalid={Boolean(error)}
                className={input}
              />
            </Field>

            <div className="flex justify-end gap-2.5">
              <Dialog.Close asChild>
                <button type="button" className={btnGhost}>Cancel</button>
              </Dialog.Close>
              <button type="submit" disabled={saving} className={btn}>{saving ? "Adding…" : "Add"}</button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
