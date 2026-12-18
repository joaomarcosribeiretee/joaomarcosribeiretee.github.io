// Lets other sections pick the Projects filter without owning its state.
// Projects listens for this event; anything can dispatch it with a filter id
// (one of PROJECT_FILTERS in src/data/projects.js).

export const FILTER_EVENT = "portfolio:projects-filter";

export const requestProjectsFilter = (filter) =>
  window.dispatchEvent(new CustomEvent(FILTER_EVENT, { detail: filter }));

// Opens a project's case modal from anywhere (the command palette).
export const OPEN_PROJECT_EVENT = "portfolio:open-project";

export const requestOpenProject = (id) =>
  window.dispatchEvent(new CustomEvent(OPEN_PROJECT_EVENT, { detail: id }));
