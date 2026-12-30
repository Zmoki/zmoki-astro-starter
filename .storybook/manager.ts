import { addons } from "storybook/manager-api";
import { STORY_RENDERED } from "storybook/internal/core-events";

// Hide the addon panel when entering a guide page (`brandParameters`) and show it
// again when leaving, leaving the user's own toggles alone in between.
addons.register("brand-pages", (api) => {
  let wasFullPage: boolean | undefined;
  api.on(STORY_RENDERED, () => {
    const isFullPage = !!api.getCurrentParameter("fullPage");
    if (isFullPage !== wasFullPage) api.togglePanel(!isFullPage);
    wasFullPage = isFullPage;
  });
});
