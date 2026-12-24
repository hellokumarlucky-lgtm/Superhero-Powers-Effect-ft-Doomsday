// Pass effect choices from the extension popup into the page script.
chrome.runtime.onMessage.addListener((message) => {
  if (message?.type !== "SHFX_SET") return;

  window.postMessage(
    {
      source: "SUPERHERO_WEBCAM_FX",
      type: "SET_EFFECT",
      effect: message.effect,
    },
    "*",
  );
});
