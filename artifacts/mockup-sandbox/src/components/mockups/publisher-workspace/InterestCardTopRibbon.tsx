import { useState } from "react";

const ink = "#191b3a";
const indigo = "#414bb3";
const teal = "#146082";

export function InterestCardTopRibbon() {
  const [hotelInterested, setHotelInterested] = useState(true);
  const [topicInterested, setTopicInterested] = useState(true);
  const [editing, setEditing] = useState(false);
  const [removed, setRemoved] = useState(false);
  const [windowText, setWindowText] = useState("Dec 22–30, 2026");
  const [draftWindow, setDraftWindow] = useState(windowText);

  const ribbon = (interested: boolean) => (
    <div
      className="flex min-h-[42px] items-center gap-2.5 border-b px-5 py-2.5"
      style={{
        color: interested ? teal : "#626579",
        background: interested ? "#e7f4fa" : "#f0eff5",
        borderColor: interested ? "#d5eaf2" : "#e5e3ec",
      }}
    >
      <span
        className="h-2 w-2 shrink-0 rounded-full"
        style={{ backgroundColor: interested ? teal : "#8c8d9c" }}
      />
      <span className="text-[14px] font-semibold leading-5">
        {interested
          ? `Interest expressed · Proposed ${windowText} · Awaiting Curacity assignment`
          : "Not yet interested · No publisher assignment"}
      </span>
    </div>
  );

  const actionToggle = (interested: boolean, onToggle: () => void) => (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={interested}
      className="inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-[14px] font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-[#414bb3]/30"
      style={{
        color: interested ? teal : "#53566b",
        borderColor: interested ? "#c7e2ed" : "#dcdbe5",
        background: interested ? "#e7f4fa" : "#fff",
      }}
    >
      <span
        className="flex h-[17px] w-[17px] items-center justify-center rounded-full border"
        style={{
          borderColor: interested ? teal : "#999aaa",
          background: interested ? teal : "transparent",
          color: "#fff",
        }}
      >
        {interested && <span className="text-[11px] leading-none">✓</span>}
      </span>
      {interested ? "Interested" : "Express interest"}
    </button>
  );

  return (
    <main
      className="min-h-[660px] w-full overflow-hidden px-5 py-4 sm:px-7"
      style={{ background: "#f6f5fa", color: ink, fontFamily: "Inter, sans-serif" }}
    >
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Poppins:wght@500;600;700&family=Space+Grotesk:wght@500;600&display=swap');
        .interest-heading { font-family: 'Poppins', sans-serif; }
        .interest-metric { font-family: 'Space Grotesk', sans-serif; }
      `}</style>
      <div className="mx-auto w-full max-w-[520px]">
        <header className="mb-3 flex h-8 items-center justify-between">
          <img
            src="/__mockup/images/publisher-workspace/curacity-vista-logo.png"
            alt="Curacity VISTA"
            className="h-[27px] w-auto object-contain object-left"
          />
          <span className="text-[14px] font-medium tracking-[0.01em] text-[#727487]">
            Publisher workspace
          </span>
        </header>

        <section
          className="mb-3 overflow-hidden rounded-[15px] border bg-white shadow-[0_3px_12px_rgba(25,27,58,0.055)]"
          style={{ borderColor: "#e8e7ef" }}
          aria-label="Hotel directory card"
        >
          {ribbon(hotelInterested && !removed)}
          <div className="flex flex-col sm:flex-row">
            <div className="h-[142px] shrink-0 overflow-hidden bg-[#e9e7ed] sm:h-auto sm:w-[180px]">
              <img
                src="/__mockup/images/publisher-workspace/aman-1.webp"
                alt="Aman New York exterior"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="flex min-w-0 flex-1 flex-col justify-center px-5 py-4">
              <div className="mb-1.5 text-[14px] font-medium text-[#747688]">
                New York City, New York
              </div>
              <h2 className="interest-heading text-[20px] font-semibold leading-[1.25] tracking-[-0.035em]">
                Aman New York
              </h2>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#f0effb] px-3 py-1.5 text-[14px] font-medium text-[#414bb3]">
                  Architecture &amp; Design
                </span>
                <span className="text-[14px] text-[#747688]">Matched topic</span>
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                {!removed && hotelInterested ? (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftWindow(windowText);
                        setEditing((value) => !value);
                      }}
                      className="text-[14px] font-semibold text-[#414bb3] underline decoration-[#c8c9e8] underline-offset-4 hover:text-[#30398e]"
                    >
                      {editing ? "Cancel edit" : "Edit interest"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRemoved(true);
                        setHotelInterested(false);
                        setEditing(false);
                      }}
                      className="text-[14px] font-medium text-[#77798a] hover:text-[#45475c]"
                    >
                      Remove
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setRemoved(false);
                      setHotelInterested(true);
                    }}
                    className="text-[14px] font-semibold text-[#414bb3] underline decoration-[#c8c9e8] underline-offset-4"
                  >
                    Restore interest
                  </button>
                )}
              </div>
              {editing && (
                <form
                  className="mt-3 flex flex-wrap items-center gap-2"
                  onSubmit={(event) => {
                    event.preventDefault();
                    setWindowText(draftWindow.trim() || "Dec 22–30, 2026");
                    setEditing(false);
                  }}
                >
                  <label htmlFor="interest-window" className="text-[14px] text-[#636579]">
                    Proposed window
                  </label>
                  <input
                    id="interest-window"
                    value={draftWindow}
                    onChange={(event) => setDraftWindow(event.target.value)}
                    className="h-9 min-w-0 rounded-lg border border-[#dcdbe7] px-2.5 text-[14px] outline-none focus:border-[#6972c5]"
                  />
                  <button
                    type="submit"
                    className="h-9 rounded-lg bg-[#414bb3] px-3 text-[14px] font-semibold text-white"
                  >
                    Save
                  </button>
                </form>
              )}
            </div>
          </div>
        </section>

        <section
          className="overflow-hidden rounded-[15px] border bg-white shadow-[0_3px_12px_rgba(25,27,58,0.055)]"
          style={{ borderColor: "#e8e7ef" }}
          aria-label="Matched topic detail card"
        >
          {ribbon(topicInterested)}
          <div className="px-5 pb-4 pt-4 sm:px-6">
            <div className="mb-2 flex items-center justify-between gap-3">
              <span className="text-[14px] font-semibold uppercase tracking-[0.09em] text-[#747688]">
                Matched topic
              </span>
              <span className="interest-metric rounded-full border border-[#deddf0] bg-[#f6f5fc] px-3 py-1.5 text-[14px] font-semibold text-[#555c9c]">
                4 hotel matches
              </span>
            </div>
            <h2 className="interest-heading text-[22px] font-semibold leading-tight tracking-[-0.035em]">
              Architecture &amp; Design
            </h2>
            <p className="mt-2 max-w-[455px] text-[15px] leading-[1.55] text-[#55576b]">
              The Crown Building’s neo-classical facade anchors a new chapter in
              New York’s architectural story.
            </p>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-[#eeedf3] pt-3">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[14px] font-medium text-[#727487]">
                  Proposed timing
                </span>
                <span className="rounded-full bg-[#f0effb] px-3 py-1.5 text-[14px] font-semibold text-[#414bb3]">
                  Dec 22–30, 2026
                </span>
              </div>
              {actionToggle(topicInterested, () => setTopicInterested((value) => !value))}
            </div>
            <p className="mt-2 text-[14px] leading-5 text-[#77798a]">
              Interest is noted; Curacity will make the publisher assignment separately.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
