import PostList from "@/components/PostList.astro";
import { posts } from "./fixtures/posts";

export default { title: "Components/PostList", component: PostList };

export const Default = {
  args: { posts, hrefs: ["/blog/", "/blog/page/2/", "/blog/page/3/"], current: 1 },
};
