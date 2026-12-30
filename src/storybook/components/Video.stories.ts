import Video from "@/components/Video.astro";

export default {
  title: "Components/Video",
  component: Video,
  args: {
    url: "https://www.youtube.com/watch?v=vfGGiFQbb7A",
    schema: false,
    slots: { default: "How redirect status codes affect which URL Google keeps." },
  },
};

export const YouTube = { name: "YouTube" };
