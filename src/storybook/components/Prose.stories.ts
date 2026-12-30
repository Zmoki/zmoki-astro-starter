import Prose from "@/components/Prose.astro";

export default {
  title: "Components/Prose",
  component: Prose,
  args: {
    slots: {
      default:
        '<h2>Rendered Markdown</h2><p>Posts, resources and legal pages render inside this panel, with <a href="/blog/">links</a>, <strong>bold</strong> and <code>code</code>.</p><ul><li>Lists</li><li>and more lists</li></ul><blockquote><p>A quote.</p></blockquote>',
    },
  },
};

export const Default = {};
