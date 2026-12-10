import { useState } from "react";

export function InterestCardTealRail() {
  const [interested, setInterested] = useState(true);
  const [editing, setEditing] = useState(false);
  const [draftInterest, setDraftInterest] = useState(true);

  const beginEdit = () => {
    setDraftInterest(interested);
    setEditing(true);
  };

  const saveEdit = () => {
    setInterested(draftInterest);
    setEditing(false);
  };

  const toggleInterest = () => {
    setInterested((current) => !current);
    setEditing(false);
  };

  const railColor = interested ? "#146082" : "#d8dce8";

  return (
    <main
      className="min-h-[100dvh] w-full px-4 py-4 sm:px-5"
      style={{
        background: "#f6f5fa",
        color: "#191b3a",
        fontFamily: "'Inter', sans-serif",
      }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@500;600;700&family=Space+Grotesk:wght@500;600;700&display=swap');
        .interest-card { animation: rise-in .5s cubic-bezier(.2,.8,.2,1) both; }
        .interest-card:nth-of-type(2) { animation-delay: .08s; }
        @keyframes rise-in { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
        @media (prefers-reduced-motion: reduce) { .interest-card { animation: none; } }
      `}</style>

      <div className="mx-auto flex w-full max-w-[580px] flex-col gap-3">
        <header className="flex h-8 items-center justify-between px-1">
          <img
            src="/__mockup/images/publisher-workspace/curacity-vista-logo.png"
            alt="Curacity VISTA"
            className="h-[22px] w-auto max-w-[170px] object-contain object-left"
          />
          <span
            className="rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[.12em]"
            style={{ background: "#e7f4fa", color: "#146082" }}
          >
            Interest preview
          </span>
        </header>

        <section
          className="interest-card relative overflow-hidden rounded-[17px] border bg-white"
          style={{
            borderColor: "#e8e9f1",
            boxShadow: "0 7px 22px rgba(35, 42, 83, .055)",
          }}
          aria-label="Hotel directory card"
        >
          <div className="absolute inset-y-0 left-0 w-[5px]" style={{ background: railColor }} />
          <div className="flex min-h-[270px] flex-col sm:flex-row">
            <div className="relative h-[132px] shrink-0 overflow-hidden bg-[#e9e8eb] sm:h-auto sm:w-[154px]">
              <img
                src="/__mockup/images/publisher-workspace/walker-1.webp"
                alt="Walker Hotel Greenwich Village exterior"
                className="h-full w-full object-cover"
              />
            </div>
            <div
              className="flex min-w-0 flex-1 flex-col justify-between gap-3 px-4 py-3.5 sm:px-5"
              style={{ background: interested ? "#f3f9fc" : "#ffffff" }}
            >
              <div>
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <p className="text-[11px] font-semibold uppercase tracking-[.14em]" style={{ color: "#69718b" }}>
                    Hotel directory
                  </p>
                  {interested && (
                    <span className="flex shrink-0 items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold" style={{ background: "#e2f0f6", color: "#146082" }}>
                      <span className="h-1.5 w-1.5 rounded-full" style={{ background: "#146082" }} />
                      Interested
                    </span>
                  )}
                </div>
                <h1 className="font-['Poppins'] text-[19px] font-semibold leading-[1.2] tracking-[-.025em]">
                  Walker Hotel Greenwich Village
                </h1>
                <p className="mt-1 text-sm text-[#626a83]">New York City, New York</p>

                <div className="mt-3.5 flex flex-wrap gap-1.5" aria-label="Matched topics">
                  <span
                    className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-semibold"
                    style={interested ? { background: "#146082", color: "#fff" } : { background: "#eef0f5", color: "#566078" }}
                  >
                    {interested && <span aria-hidden="true">✓</span>}
                    Fine Dining
                  </span>
                  <span className="rounded-full px-2.5 py-1.5 text-xs font-medium" style={{ background: "#eaedf3", color: "#536078" }}>
                    Boutique Hotels
                  </span>
                </div>
              </div>

              <div>
                {interested ? (
                  <div className="mb-3 rounded-[10px] border border-[#dcecf3] bg-white/80 px-3 py-2">
                    <p className="text-xs font-medium text-[#69718b]">Your proposed timing</p>
                    <p className="mt-0.5 font-['Space_Grotesk'] text-[15px] font-semibold tracking-[-.02em] text-[#146082]">
                      Dec 22–30, 2026
                    </p>
                  </div>
                ) : (
                  <p className="mb-3 text-sm leading-5 text-[#69718b]">
                    Matched opportunity · Fine Dining
                  </p>
                )}
                <div className="flex items-center gap-2">
                  {interested ? (
                    <>
                      <button
                        type="button"
                        onClick={beginEdit}
                        className="rounded-lg border px-3 py-2 text-sm font-semibold transition-colors hover:bg-[#e7f4fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#146082]"
                        style={{ borderColor: "#146082", color: "#146082" }}
                      >
                        Edit interest
                      </button>
                      <button
                        type="button"
                        onClick={toggleInterest}
                        className="rounded-lg px-2.5 py-2 text-sm font-medium text-[#69718b] transition-colors hover:bg-white hover:text-[#191b3a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#146082]"
                      >
                        Remove
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={toggleInterest}
                      className="rounded-lg px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#0d506e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#146082]"
                      style={{ background: "#146082" }}
                    >
                      Express interest
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          className="interest-card relative overflow-hidden rounded-[17px] border bg-white"
          style={{
            borderColor: "#e8e9f1",
            boxShadow: "0 7px 22px rgba(35, 42, 83, .055)",
          }}
          aria-label="Matched topic detail card"
        >
          <div className="absolute inset-y-0 left-0 w-[5px]" style={{ background: railColor }} />
          <div className="p-4 pl-5 sm:px-5 sm:py-4 sm:pl-6">
            <div className="mb-2 flex items-center justify-between gap-3">
              <p className="text-[11px] font-semibold uppercase tracking-[.14em] text-[#69718b]">
                Matched topic · Fine Dining
              </p>
              {interested && (
                <span className="rounded-full px-2.5 py-1 text-xs font-semibold" style={{ background: "#e7f4fa", color: "#146082" }}>
                  Interested
                </span>
              )}
            </div>
            <h2 className="font-['Poppins'] text-[20px] font-semibold leading-tight tracking-[-.025em]">
              A table worth travelling for
            </h2>
            <p className="mt-1 text-sm text-[#626a83]">
              Walker Hotel Greenwich Village <span className="px-1 text-[#b1b6c4">·</span> New York City, New York
            </p>

            <div className="mt-3 flex items-start gap-3 rounded-xl bg-[#f7f8fb] p-2.5">
              <img
                src="/__mockup/images/publisher-workspace/dining.jpg"
                alt="A thoughtfully presented market-to-table dish at Society Cafe"
                className="h-[68px] w-[88px] shrink-0 rounded-lg object-cover"
              />
              <div className="min-w-0 py-0.5">
                <p className="font-['Poppins'] text-sm font-semibold text-[#252944]">Society Cafe</p>
                <p className="mt-1 text-sm leading-[1.4] text-[#5f667e]">
                  Market-to-table cooking with seasonal ingredients, served in a light-filled dining room.
                </p>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <div>
                {interested ? (
                  <>
                    <p className="text-sm font-medium text-[#146082]">
                      Interest expressed <span className="px-1 text-[#a1adba">·</span> Awaiting Curacity assignment
                    </p>
                    <p className="mt-1 text-sm text-[#69718b]">
                      Your proposed timing: <span className="font-['Space_Grotesk'] font-semibold text-[#29334c]">Dec 22–30, 2026</span>
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-[#69718b]">A matched Fine Dining opportunity</p>
                )}
              </div>
              <div className="flex items-center gap-2">
                {interested ? (
                  <>
                    <button
                      type="button"
                      onClick={beginEdit}
                      className="rounded-lg border px-3 py-2 text-sm font-semibold transition-colors hover:bg-[#e7f4fa] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#146082]"
                      style={{ borderColor: "#146082", color: "#146082" }}
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={toggleInterest}
                      className="rounded-lg px-2 py-2 text-sm font-medium text-[#69718b] hover:bg-[#f2f3f7] hover:text-[#191b3a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#146082]"
                    >
                      Remove
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={toggleInterest}
                    className="rounded-lg px-3 py-2 text-sm font-semibold text-white hover:bg-[#0d506e] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#146082]"
                    style={{ background: "#146082" }}
                  >
                    Express interest
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>

        {editing && (
          <div className="fixed inset-0 z-20 flex items-center justify-center bg-[#191b3a]/20 px-4" role="presentation" onMouseDown={(event) => {
            if (event.target === event.currentTarget) setEditing(false);
          }}>
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="edit-interest-title"
              className="w-full max-w-[360px] rounded-2xl border border-[#e5e7ef] bg-white p-5 shadow-[0_20px_60px_rgba(25,27,58,.18)]"
            >
              <p className="text-xs font-semibold uppercase tracking-[.12em] text-[#146082]">Your response</p>
              <h2 id="edit-interest-title" className="mt-1 font-['Poppins'] text-lg font-semibold">Edit your interest</h2>
              <p className="mt-1 text-sm leading-5 text-[#69718b]">
                Expressing interest lets Curacity know you would like to be considered. It is not an assignment.
              </p>
              <label className="mt-4 flex cursor-pointer items-center gap-3 rounded-xl border border-[#dcecf3] bg-[#f3f9fc] p-3">
                <input
                  type="checkbox"
                  checked={draftInterest}
                  onChange={(event) => setDraftInterest(event.target.checked)}
                  className="h-4 w-4 accent-[#146082]"
                />
                <span className="text-sm font-semibold text-[#25334a]">I’m interested in this opportunity</span>
              </label>
              {draftInterest && (
                <div className="mt-3 rounded-xl bg-[#f7f8fb] px-3 py-2.5">
                  <p className="text-sm text-[#69718b]">Your proposed timing</p>
                  <p className="mt-0.5 font-['Space_Grotesk'] text-sm font-semibold text-[#146082]">Dec 22–30, 2026</p>
                </div>
              )}
              <div className="mt-5 flex justify-end gap-2">
                <button type="button" onClick={() => setEditing(false)} className="rounded-lg px-3 py-2 text-sm font-semibold text-[#69718b] hover:bg-[#f2f3f7]">Cancel</button>
                <button type="button" onClick={saveEdit} className="rounded-lg px-3.5 py-2 text-sm font-semibold text-white hover:bg-[#0d506e]" style={{ background: "#146082" }}>Save changes</button>
              </div>
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
