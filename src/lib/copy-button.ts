// Wires up every [data-copy-button]: it copies the <code> of the <pre> beside it. Code blocks
// in Markdown get one from rehypeCodeBlockCopy.
document.querySelectorAll<HTMLButtonElement>("[data-copy-button]").forEach((button) => {
  const label = button.innerHTML;
  button.addEventListener("click", async () => {
    const code = button.parentElement?.querySelector("pre code");
    if (!code?.textContent) return;
    try {
      await navigator.clipboard.writeText(code.textContent);
    } catch {
      // No clipboard access (plain http, or denied): select the code to copy by hand.
      getSelection()?.selectAllChildren(code);
      return;
    }
    button.textContent = "Copied";
    setTimeout(() => (button.innerHTML = label), 2000);
  });
});
