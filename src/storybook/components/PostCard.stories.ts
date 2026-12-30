import PostCard from "@/components/PostCard.astro";
import { posts } from "./fixtures/posts";

export default { title: "Components/PostCard", component: PostCard };

export const Default = { args: { post: posts[1] } };
export const WithCategory = { args: { post: posts[0] } };
export const Featured = { args: { post: posts[0], featured: true } };
