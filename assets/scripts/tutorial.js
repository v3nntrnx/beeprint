const TUTORIAL_KEY = "beePrintTutorialComplete";

export function initTutorial({
  $,
  app,
  storageDialog,
  storageToggle,
  hasStorageConsent,
  storageGet,
  storageSet,
  setMobileView,
  getSelectedGoals,
  setSelectedGoals,
  clearFocusPath,
  refreshGross,
  buildChips,
  render,
  status,
  goalsStorageKey,
}) {
  const tutorialLayer = $("tutorial-layer");
  const tutorialCard = tutorialLayer.querySelector(".tutorial-card");
  const tutorialSteps = [
    { selector: "#goal-btn-gummyballer", title: "Choose your goals", copy: "Pick the items you want to make or buy. Select more than one to combine their material requirements." },
    { selector: "#n-gumdrops", title: "Focus on a recipe", copy: "Click a plan card to focus the graph on that item's recipes and ingredients. Click it again or press Escape to return to the full plan." },
    ...(innerWidth > 900 ? [{
      selector: "#sidebar-resizer",
      title: "Use compact mode",
      copy: "After the tutorial, drag the divider beside the sidebar left until it becomes icon-only. Drag it right to show labels again. You can also focus the divider and use the Left and Right arrow keys.",
    }] : []),
    { selector: ".graph-ticket-balance", title: "Track your tickets", copy: "Change your ticket amount here. BeePrint uses this balance when checking shop purchases." },
    { selector: "#n-swirled_waxes .recipe-plan-toggle", title: "Hide ingredients when needed", copy: "The eye button switches an item to gather-or-buy-only, so its recipe ingredients no longer expand into your plan." },
    { selector: "#n-gumdrops .buy-item", title: "Open the shop", copy: "Use the cart button to choose a number of bundles, review the total cost, and confirm a purchase." },
    { selector: ".lists .panel:first-child h2", title: "Track your progress", copy: "These lists summarize what remains to gather and craft across your selected goals." },
    { selector: "#export-requirements", title: "Take your plan with you", copy: "Export a readable inventory and requirements list whenever you need it. You can skip or finish the tour at any time." },
  ];

  let tutorialStarted = false;
  let tutorialIndex = 0;
  let tutorialTarget = null;
  let tutorialOriginalGoals = [];
  let tutorialOriginalMobileView = "goals";

  function hasCompletedTutorial() {
    if (hasStorageConsent() && storageGet(TUTORIAL_KEY) === "yes") return true;
    try { return sessionStorage.getItem(TUTORIAL_KEY) === "yes"; } catch { return false; }
  }

  function rememberTutorialCompletion() {
    if (hasStorageConsent() && storageToggle.checked && storageSet(TUTORIAL_KEY, "yes")) return;
    try { sessionStorage.setItem(TUTORIAL_KEY, "yes"); } catch {}
  }

  function positionTutorial() {
    if (!tutorialTarget || tutorialLayer.hidden) return;
    const rect = tutorialTarget.getBoundingClientRect();
    const panelRect = tutorialCard.getBoundingClientRect();
    tutorialLayer.style.setProperty("--spot-x", rect.left + rect.width / 2 + "px");
    tutorialLayer.style.setProperty("--spot-y", rect.top + rect.height / 2 + "px");
    tutorialLayer.style.setProperty("--spot-width", Math.max(26, rect.width / 2 + 12) + "px");
    tutorialLayer.style.setProperty("--spot-height", Math.max(22, rect.height / 2 + 12) + "px");
    const gap = 14, margin = 16, centerX = rect.left + rect.width / 2, centerY = rect.top + rect.height / 2;
    const candidates = [
      { left: centerX - panelRect.width / 2, top: rect.bottom + gap },
      { left: centerX - panelRect.width / 2, top: rect.top - panelRect.height - gap },
      { left: rect.right + gap, top: centerY - panelRect.height / 2 },
      { left: rect.left - panelRect.width - gap, top: centerY - panelRect.height / 2 },
    ];
    const fits = candidates.find(({ left, top }) => left >= margin && top >= margin
      && left + panelRect.width <= innerWidth - margin && top + panelRect.height <= innerHeight - margin
      && (left + panelRect.width <= rect.left || left >= rect.right
        || top + panelRect.height <= rect.top || top >= rect.bottom));
    const placement = fits || {
      left: Math.max(margin, Math.min(innerWidth - panelRect.width - margin, centerX - panelRect.width / 2)),
      top: Math.max(margin, Math.min(innerHeight - panelRect.height - margin, rect.top - panelRect.height - gap)),
    };
    tutorialCard.style.left = placement.left + "px";
    tutorialCard.style.top = placement.top + "px";
  }

  function finishTutorial() {
    if (!tutorialStarted) return;
    tutorialStarted = false;
    if (tutorialTarget) tutorialTarget.classList.remove("tutorial-target");
    tutorialTarget = null;
    tutorialLayer.hidden = true;
    app.inert = false;
    if (innerWidth <= 900) setMobileView(tutorialOriginalMobileView);
    setSelectedGoals(tutorialOriginalGoals);
    if (hasStorageConsent() && storageToggle.checked) {
      storageSet(goalsStorageKey, JSON.stringify(tutorialOriginalGoals));
    }
    refreshGross();
    buildChips();
    render(true);
    rememberTutorialCompletion();
  }

  function showTutorialStep() {
    if (tutorialTarget) tutorialTarget.classList.remove("tutorial-target");
    const stepInfo = tutorialSteps[tutorialIndex];
    if (innerWidth <= 900) {
      setMobileView(stepInfo.selector.startsWith("#goal-btn") ? "goals" : "plan", false);
    }
    const target = document.querySelector(stepInfo.selector);
    if (!target) {
      status("The tutorial could not find a page item. You can continue using BeePrint normally.", "error");
      finishTutorial();
      return;
    }
    tutorialTarget = target;
    tutorialTarget.classList.add("tutorial-target");
    $("tutorial-title").textContent = stepInfo.title;
    $("tutorial-copy").textContent = stepInfo.copy;
    $("tutorial-step-count").textContent = "Step " + (tutorialIndex + 1) + " of " + tutorialSteps.length;
    $("tutorial-back").disabled = tutorialIndex === 0;
    $("tutorial-next").textContent = tutorialIndex === tutorialSteps.length - 1 ? "Finish" : "Next";
    tutorialTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
    requestAnimationFrame(positionTutorial);
    setTimeout(positionTutorial, 160);
  }

  function startTutorial(replay = false) {
    if (tutorialStarted || (!replay && hasCompletedTutorial()) || storageDialog.open) return;
    tutorialStarted = true;
    tutorialOriginalGoals = [...getSelectedGoals()];
    tutorialOriginalMobileView = app.classList.contains("mobile-plan-view") ? "plan" : "goals";
    setSelectedGoals([...new Set([...tutorialOriginalGoals, "gummyballer", "heat_treated_planter", "cobalt_guard"])]);
    clearFocusPath();
    refreshGross();
    buildChips();
    render(true);
    app.inert = true;
    tutorialLayer.hidden = false;
    tutorialIndex = 0;
    showTutorialStep();
    $("tutorial-next").focus();
  }

  $("tutorial-skip").onclick = finishTutorial;
  $("tutorial-open").addEventListener("click", () => startTutorial(true));
  $("mobile-help-button").addEventListener("click", () => startTutorial(true));
  $("tutorial-back").onclick = () => {
    if (tutorialIndex > 0) {
      tutorialIndex--;
      showTutorialStep();
      $("tutorial-next").focus();
    }
  };
  $("tutorial-next").onclick = () => {
    if (tutorialIndex === tutorialSteps.length - 1) {
      finishTutorial();
      return;
    }
    tutorialIndex++;
    showTutorialStep();
    $("tutorial-next").focus();
  };
  tutorialCard.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      finishTutorial();
    } else if (event.key === "Tab") {
      const buttons = [...tutorialCard.querySelectorAll("button:not(:disabled)")];
      const first = buttons[0], last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  });
  window.addEventListener("resize", positionTutorial);
  if (storageDialog.open) {
    storageDialog.addEventListener("close", () => setTimeout(startTutorial, 0), { once: true });
  } else {
    setTimeout(startTutorial, 0);
  }
}
