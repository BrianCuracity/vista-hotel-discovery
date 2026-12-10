const stages = [
  {
    id: "gathering",
    title: "Gathering hotels",
    description: "Select hotels and shape the idea.",
  },
  {
    id: "in-progress",
    title: "In progress",
    description: "Hotels are decided; the article is being drafted.",
  },
  {
    id: "published",
    title: "Published",
    description: "The article is live.",
  },
] as const;

type ContentStage = (typeof stages)[number]["id"];

type ContentStagesProps = {
  stage: ContentStage;
};

export function ContentStages({ stage }: ContentStagesProps) {
  const currentIndex = stages.findIndex((item) => item.id === stage);

  return (
    <nav className="hd-content-stages" aria-label="Content workflow">
      <ol aria-label="Content stages">
        {stages.map((item, index) => {
          const state = index < currentIndex ? "completed" : index === currentIndex ? "current" : "future";
          const stateLabel = state === "current" ? "Current" : state === "completed" ? "Completed" : "Upcoming";

          return (
            <li
              className={`hd-content-stage hd-content-stage-${state}`}
              key={item.id}
              {...(state === "current" ? { "aria-current": "step" as const } : {})}
            >
              <span className="hd-content-stage-marker" aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <div className="hd-content-stage-copy">
                <span className="hd-content-stage-state">{stateLabel}</span>
                <strong className="hd-content-stage-title">{item.title}</strong>
                <span className="hd-content-stage-description">{item.description}</span>
              </div>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
