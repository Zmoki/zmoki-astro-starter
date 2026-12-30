import Step from "@/components/blocks/Step.astro";
import Stepper from "@/components/blocks/Stepper.astro";
import Prose from "@/components/Prose.astro";

const step = (title: string, text: string) => ({
  component: Step,
  props: { title },
  slots: { default: `<p>${text}</p>` },
});

export default {
  title: "Components/Stepper",
  component: Stepper,
  decorators: [Prose],
  args: {
    slots: {
      default: [
        step("Get the code", "Use the repo as a template."),
        step("Make it yours", "Set the domain, the name and the colors."),
        step("Deploy", "Push to main."),
      ],
    },
  },
};

export const Default = {};
