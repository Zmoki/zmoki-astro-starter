import { addons } from "storybook/manager-api";
import { STORY_RENDERED } from "storybook/internal/core-events";

// Brand pages are full pages: hide the addon panel there, show it for components.
addons.register("brand-pages", (api) => {
  api.on(STORY_RENDERED, () => {
    api.togglePanel(!api.getCurrentStoryData()?.title.startsWith("Brand/"));
  });
});
