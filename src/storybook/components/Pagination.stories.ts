import Pagination from "@/components/Pagination.astro";

const hrefs = Array.from({ length: 12 }, (_, i) => (i === 0 ? "/blog/" : `/blog/page/${i + 1}/`));

export default { title: "Components/Pagination", component: Pagination, args: { hrefs } };

export const First = { args: { current: 1 } };
export const Middle = { args: { current: 6 } };
export const Last = { args: { current: 12 } };
