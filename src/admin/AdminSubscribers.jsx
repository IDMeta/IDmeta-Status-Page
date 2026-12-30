import { useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { Search, Users } from "lucide-react";
import AddSubscriberDialog from "./AddSubscriberDialog";
import { PageHeader, panel, input, btnGhost, btnDanger, formatPht } from "./AdminShared";

/** Subscribers: search, add, and a table of everyone who gets status emails, with a Remove button that asks first. */
export default function AdminSubscribers({ subscribers, onAdd, onRemove }) {
  const [removing, setRemoving] = useState(null); // email waiting for "Are you sure?" (null = no popup)
  const [searchText, setSearchText] = useState(""); // what is typed in the search bar
  const [search, setSearch] = useState(""); // what the table is filtered by, set when Enter is pressed

  const matches = subscribers.filter((subscriber) => subscriber.email.toLowerCase().includes(search));

  function handleSearch(event) {
    event.preventDefault(); // stop the browser reloading the page
    setSearch(searchText.trim().toLowerCase());
  }

  const th = "h-12 px-4 text-left text-sm font-medium text-zinc-500";
  const td = "h-[53px] px-4 text-sm";

  return (
    <>
      <PageHeader Icon={Users} title="Subscribers">
        {subscribers.length} {subscribers.length === 1 ? "person gets" : "people get"} an email when a status changes.
      </PageHeader>

      <div className="mb-4 flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <form role="search" onSubmit={handleSearch} className="relative sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" aria-hidden="true" />
          <input
            type="search"
            aria-label="Search subscribers by email"
            placeholder="Search by email"
            value={searchText}
            onChange={(event) => {
              setSearchText(event.target.value);
              if (!event.target.value) setSearch(""); // cleared: show everyone again
            }}
            className={`${input} h-10 pl-9`}
          />
        </form>

        <AddSubscriberDialog subscribers={subscribers} onAdd={onAdd} />
      </div>

      <div className={`${panel} overflow-x-auto`}>
        <table className="w-full border-collapse">
          <thead>
            <tr className="border-b border-zinc-100">
              <th className={th}>Email</th>
              <th className={th}>Subscribed</th>
              <th className={`${th} text-right`}>Action</th>
            </tr>
          </thead>
          <tbody>
            {matches.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-12 text-center text-zinc-500 [overflow-wrap:anywhere]">
                  {search ? `No subscribers match “${search}”.` : "No subscribers yet."}
                </td>
              </tr>
            ) : (
              matches.map((subscriber) => (
                <tr key={subscriber.email} className="border-b border-zinc-100 last:border-b-0">
                  <td className={`${td} text-zinc-950`}>{subscriber.email}</td>
                  <td className={`${td} whitespace-nowrap text-zinc-600`}>{formatPht(subscriber.created_at)}</td>
                  <td className={`${td} text-right`}>
                    <button
                      type="button"
                      onClick={() => setRemoving(subscriber.email)}
                      aria-label={`Remove ${subscriber.email}`}
                      className="h-9 rounded-lg border border-transparent px-3 font-medium text-bad hover:border-bad-line hover:bg-bad-soft"
                    >
                      Remove
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <Dialog.Root open={removing !== null} onOpenChange={(isOpen) => !isOpen && setRemoving(null)}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-40 bg-[rgba(11,16,51,.45)]" />
          <Dialog.Content className="fixed left-1/2 top-1/2 z-50 w-[min(440px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 rounded-xl bg-white p-6 shadow-[0_20px_50px_rgba(11,16,51,.25)]">
            <Dialog.Title className="mb-2 text-lg font-semibold text-zinc-950">Remove subscriber?</Dialog.Title>
            <Dialog.Description className="mb-5 text-sm text-zinc-500">
              {removing} will stop receiving status emails.
            </Dialog.Description>
            <div className="flex justify-end gap-2.5">
              <Dialog.Close asChild>
                <button type="button" className={btnGhost}>Cancel</button>
              </Dialog.Close>
              <button
                type="button"
                className={btnDanger}
                onClick={() => {
                  onRemove(removing);
                  setRemoving(null);
                }}
              >
                Remove
              </button>
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
