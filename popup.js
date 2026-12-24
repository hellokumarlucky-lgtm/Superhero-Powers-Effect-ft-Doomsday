const statusText = document.getElementById("status");
const buttons = [...document.querySelectorAll("[data-effect]")];
const allowed = ["laser", "web", "mask", "magic", "off"];

// Sends your chosen power to the call tab.
async function choosePower(effect) {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (
    !tab ||
    !tab.id ||
    !/^https:\/\/(meet\.google\.com|web\.whatsapp\.com)\//.test(tab.url || "")
  ) {
    statusText.textContent =
      "Open Google Meet or WhatsApp Web first, then join a call.";
    return;
  }
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "SHFX_SET", effect });
    await chrome.storage.local.set({ lastEffect: effect });
    statusText.textContent =
      effect === "off"
        ? "Back to normal you."
        : "Power on! Take a look at your preview.";
    buttons.forEach((button) =>
      button.classList.toggle("active", button.dataset.effect === effect),
    );
  } catch (e) {
    statusText.textContent =
      "That didn’t work. Refresh your call tab and try again.";
  }
}
buttons.forEach((button) =>
  button.addEventListener("click", () => choosePower(button.dataset.effect)),
);
chrome.storage.local.get("lastEffect").then(({ lastEffect }) => {
  if (allowed.includes(lastEffect))
    buttons.forEach((button) =>
      button.classList.toggle("active", button.dataset.effect === lastEffect),
    );
});
