import { addons } from "storybook/manager-api";
import { STORY_RENDERED } from "storybook/internal/core-events";

// Brand pages are full pages: hide the addon panel when entering them and show it
// again when leaving, leaving the user's own toggles alone in between.
addons.register("brand-pages", (api) => {
  let wasBrand: boolean | undefined;
  api.on(STORY_RENDERED, () => {
    const isBrand = !!api.getCurrentStoryData()?.title.startsWith("Brand/");
    if (isBrand !== wasBrand) api.togglePanel(!isBrand);
    wasBrand = isBrand;
  });
});
