// Guide pages are full pages, not components: no padding and no addon panel tabs.
export const guideParameters = {
  // Read by .storybook/manager.ts, which hides the addon panel.
  fullPage: true,
  layout: "fullscreen",
  controls: { disable: true },
  actions: { disable: true },
  interactions: { disable: true },
};
