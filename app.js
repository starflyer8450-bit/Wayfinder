let actions = loadActions();

const appState = {
  currentView: "main",
  currentListMode: "open",
  selectedActionId: null,
  selectedTag: null,
  selectedSmartView: null,
  urgencyFilter: "all",
  tagFilter: "all",
  preferredTag: null,
  mandateRitualDismissed: false
};

window.appState = appState;

function getActionById(id) {
  return actions.find(function (a) {
    return a.id === id;
  });
}

function shouldShowMandateRitual() {
  const hasMandate = actions.some(function (action) {
    return action.isMandate && (!action.status || action.status === "open");
  });

  const hasOpenActions = actions.some(function (action) {
    return !action.status || action.status === "open";
  });

  return !hasMandate && hasOpenActions && !appState.mandateRitualDismissed;
}

function getDefaultView() {
  if (shouldShowMandateRitual()) {
    return "mandateRitual";
  }

  return "main";
}

function setView(viewName, options) {
  appState.currentView = viewName;

  if (options && options.mode) {
    appState.currentListMode = options.mode;
  }

  if (options && options.selectedActionId) {
    appState.selectedActionId = options.selectedActionId;
  }

  if (options && options.selectedTag) {
    appState.selectedTag = options.selectedTag;
  }

  if (options && options.selectedSmartView) {
    appState.selectedSmartView = options.selectedSmartView;
  }

  if (options && options.urgencyFilter) {
    appState.urgencyFilter = options.urgencyFilter;
  }

  if (options && options.tagFilter) {
    appState.tagFilter = options.tagFilter;
  }

  renderCurrentView();
}

function renderCurrentView() {
  if (appState.currentView === "mandateRitual") {
    renderMandateRitualView(actions, appState.preferredTag);
    bindMandateRitualEvents();
    return;
  }

  if (appState.currentView === "main") {
    renderMainView(actions);
    bindMainViewEvents();
    return;
  }

  if (appState.currentView === "viewMenu") {
    renderViewMenu();
    bindViewMenuEvents();
    return;
  }

  if (appState.currentView === "smartViewsMenu") {
    renderSmartViewsMenu();
    bindSmartViewsMenuEvents();
    return;
  }

  if (appState.currentView === "smartViewList") {
    renderSmartViewList(actions, appState.selectedSmartView);
    bindSmartViewListEvents();
    bindTagChipEvents();
    return;
  }

  if (appState.currentView === "listAll") {
    renderActionList(actions, "all", appState.urgencyFilter, appState.tagFilter);
    bindActionListEvents("all");
    bindTagChipEvents();
    return;
  }

  if (appState.currentView === "listOpen") {
    renderActionList(actions, "open", appState.urgencyFilter, appState.tagFilter);
    bindActionListEvents("open");
    bindTagChipEvents();
    return;
  }

  if (appState.currentView === "listClosed") {
    renderActionList(actions, "closed", appState.urgencyFilter, appState.tagFilter);
    bindActionListEvents("closed");
    bindTagChipEvents();
    return;
  }

  if (appState.currentView === "listDeleted") {
    renderActionList(actions, "deleted", "all", "all");
    bindActionListEvents("deleted");
    return;
  }

  if (appState.currentView === "addForm") {
    renderAddForm();
    bindAddFormEvents();
    return;
  }

  if (appState.currentView === "editList") {
    renderEditList(actions);
    bindEditListEvents();
    bindTagChipEvents();
    return;
  }

  if (appState.currentView === "editForm") {
    const action = getActionById(appState.selectedActionId);

    if (!action || action.status === "deleted") {
      setView("editList");
      return;
    }

    renderEditForm(action);
    bindEditFormEvents(action.id);
    return;
  }

  if (appState.currentView === "tagSummary") {
    renderTagSummary(actions);
    bindTagSummaryEvents();
    return;
  }

  if (appState.currentView === "tagView") {
    renderTagView(actions, appState.selectedTag);
    bindTagViewEvents();
    bindTagChipEvents();
    return;
  }
}

function bindMandateRitualEvents() {
  const dismissBtn = document.getElementById("dismissMandateRitualBtn");

  if (dismissBtn) {
    dismissBtn.onclick = function () {
      appState.mandateRitualDismissed = true;
      setView("main");
    };
  }

  document.querySelectorAll("[data-assume-mandate]").forEach(function (btn) {
    btn.onclick = function () {
      actions = setMandate(actions, btn.dataset.assumeMandate);
      saveActions(actions);
      appState.mandateRitualDismissed = false;
      setView("main");
    };
  });
}

function bindMainViewEvents() {
  const addBtn = document.getElementById("goAddActionBtn");
  const viewBtn = document.getElementById("goViewActionsBtn");
  const editBtn = document.getElementById("goEditActionsBtn");
  const tagBtn = document.getElementById("goViewTagsBtn");
  const smartBtn = document.getElementById("goSmartViewsBtn");
  const suggestedBtn = document.getElementById("assumeSuggestedMandateBtn");
  const tagSelect = document.getElementById("preferredTagSelect");

  if (addBtn) addBtn.onclick = function () { setView("addForm"); };
  if (viewBtn) viewBtn.onclick = function () { setView("viewMenu"); };
  if (editBtn) editBtn.onclick = function () { setView("editList"); };
  if (tagBtn) tagBtn.onclick = function () { setView("tagSummary"); };
  if (smartBtn) smartBtn.onclick = function () { setView("smartViewsMenu"); };

  if (suggestedBtn) {
    suggestedBtn.onclick = function () {
      const id = suggestedBtn.dataset.suggestedMandate;
      actions = setMandate(actions, id);
      saveActions(actions);
      appState.mandateRitualDismissed = false;
      setView("main");
    };
  }

  if (tagSelect) {
    tagSelect.value = appState.preferredTag || "";

    tagSelect.onchange = function () {
      appState.preferredTag = tagSelect.value || null;
      setView("main");
    };
  }
}

function bindViewMenuEvents() {
  document.getElementById("viewAllBtn").onclick = function () {
    setView("listAll", { mode: "all" });
  };

  document.getElementById("viewOpenBtn").onclick = function () {
    setView("listOpen", { mode: "open" });
  };

  document.getElementById("viewClosedBtn").onclick = function () {
    setView("listClosed", { mode: "closed" });
  };

  document.getElementById("viewDeletedBtn").onclick = function () {
    setView("listDeleted", { mode: "deleted" });
  };

  document.getElementById("returnMainBtn").onclick = function () {
    setView("main");
  };
}

function bindSmartViewsMenuEvents() {
  document.getElementById("smartTodayBtn").onclick = function () {
    setView("smartViewList", { selectedSmartView: "today" });
  };

  document.getElementById("smartOverdueBtn").onclick = function () {
    setView("smartViewList", { selectedSmartView: "overdue" });
  };

  document.getElementById("smartTomorrowBtn").onclick = function () {
    setView("smartViewList", { selectedSmartView: "tomorrow" });
  };

  document.getElementById("returnMainBtn").onclick = function () {
    setView("main");
  };
}

function bindSmartViewListEvents() {
  document.getElementById("returnSmartViewsBtn").onclick = function () {
    setView("smartViewsMenu");
  };

  document.querySelectorAll("[data-mandate]").forEach(function (btn) {
    btn.onclick = function () {
      actions = setMandate(actions, btn.dataset.mandate);
      saveActions(actions);
      setView("smartViewList", { selectedSmartView: appState.selectedSmartView });
    };
  });

  document.querySelectorAll("[data-clear-mandate]").forEach(function (btn) {
    btn.onclick = function () {
      actions = clearMandate(actions);
      saveActions(actions);
      setView("smartViewList", { selectedSmartView: appState.selectedSmartView });
    };
  });

  document.querySelectorAll("[data-close]").forEach(function (btn) {
    btn.onclick = function () {
      actions = closeAction(actions, btn.dataset.close);
      saveActions(actions);
      setView("smartViewList", { selectedSmartView: appState.selectedSmartView });
    };
  });

  document.querySelectorAll("[data-delete]").forEach(function (btn) {
    btn.onclick = function () {
      if (!confirm("Delete action?")) return;
      actions = deleteAction(actions, btn.dataset.delete);
      saveActions(actions);
      setView("smartViewList", { selectedSmartView: appState.selectedSmartView });
    };
  });
}

function bindActionListEvents(mode) {
  document.getElementById("returnViewMenuBtn").onclick = function () {
    setView("viewMenu");
  };

  if (mode !== "deleted") {
    document.getElementById("applyFiltersBtn").onclick = function () {
      appState.urgencyFilter = document.getElementById("urgencyFilter").value;
      appState.tagFilter = document.getElementById("tagFilter").value;
      setView(appState.currentView);
    };

    document.getElementById("clearFiltersBtn").onclick = function () {
      appState.urgencyFilter = "all";
      appState.tagFilter = "all";
      setView(appState.currentView);
    };
  }

  document.querySelectorAll("[data-mandate]").forEach(function (btn) {
    btn.onclick = function () {
      actions = setMandate(actions, btn.dataset.mandate);
      saveActions(actions);
      setView(appState.currentView);
    };
  });

  document.querySelectorAll("[data-clear-mandate]").forEach(function (btn) {
    btn.onclick = function () {
      actions = clearMandate(actions);
      saveActions(actions);
      setView(appState.currentView);
    };
  });

  document.querySelectorAll("[data-close]").forEach(function (btn) {
    btn.onclick = function () {
      actions = closeAction(actions, btn.dataset.close);
      saveActions(actions);
      setView(appState.currentView);
    };
  });

  document.querySelectorAll("[data-reopen]").forEach(function (btn) {
    btn.onclick = function () {
      actions = reopenAction(actions, btn.dataset.reopen);
      saveActions(actions);
      setView(appState.currentView);
    };
  });

  document.querySelectorAll("[data-delete]").forEach(function (btn) {
    btn.onclick = function () {
      if (!confirm("Delete action?")) return;
      actions = deleteAction(actions, btn.dataset.delete);
      saveActions(actions);
      setView(appState.currentView);
    };
  });

  document.querySelectorAll("[data-restore]").forEach(function (btn) {
    btn.onclick = function () {
      actions = restoreAction(actions, btn.dataset.restore);
      saveActions(actions);
      setView("listDeleted", { mode: "deleted" });
    };
  });

  document.querySelectorAll("[data-purge]").forEach(function (btn) {
    btn.onclick = function () {
      if (!confirm("Permanently purge this action?")) return;
      actions = purgeAction(actions, btn.dataset.purge);
      saveActions(actions);
      setView("listDeleted", { mode: "deleted" });
    };
  });
}

function bindAddFormEvents() {
  document.getElementById("saveAddBtn").onclick = function () {
    const title = document.getElementById("title").value.trim();
    const dueDate = document.getElementById("dueDate").value;
    const tagInput = document.getElementById("tag").value.trim();

    if (!title) {
      alert("Title required");
      return;
    }

    const action = createAction(title, dueDate, tagInput);
    actions.push(action);
    saveActions(actions);
    appState.mandateRitualDismissed = false;
    setView(getDefaultView());
  };

  document.getElementById("cancelAddBtn").onclick = function () {
    setView(getDefaultView());
  };
}

function bindEditListEvents() {
  document.getElementById("returnMainBtn").onclick = function () {
    setView("main");
  };

  document.querySelectorAll("[data-edit]").forEach(function (btn) {
    btn.onclick = function () {
      setView("editForm", { selectedActionId: btn.dataset.edit });
    };
  });
}

function bindEditFormEvents(actionId) {
  document.getElementById("saveEditBtn").onclick = function () {
    const title = document.getElementById("editTitle").value.trim();
    const dueDate = document.getElementById("editDueDate").value;
    const tagInput = document.getElementById("editTags").value;

    if (!title) {
      alert("Title required");
      return;
    }

    actions = updateAction(actions, actionId, {
      title: title,
      dueDate: dueDate,
      tags: tagInput
        ? tagInput.split(",").map(function (t) {
            return t.trim();
          }).filter(function (t) {
            return t.length > 0;
          })
        : []
    });

    saveActions(actions);
    appState.mandateRitualDismissed = false;
    setView("editList");
  };

  document.getElementById("cancelEditBtn").onclick = function () {
    setView("editList");
  };
}

function bindTagSummaryEvents() {
  document.getElementById("returnMainBtn").onclick = function () {
    setView("main");
  };

  document.querySelectorAll("[data-tag-view]").forEach(function (btn) {
    btn.onclick = function () {
      setView("tagView", { selectedTag: btn.dataset.tagView });
    };
  });
}

function bindTagViewEvents() {
  document.getElementById("returnTagSummaryBtn").onclick = function () {
    setView("tagSummary");
  };

  document.querySelectorAll("[data-mandate]").forEach(function (btn) {
    btn.onclick = function () {
      actions = setMandate(actions, btn.dataset.mandate);
      saveActions(actions);
      setView("tagView", { selectedTag: appState.selectedTag });
    };
  });

  document.querySelectorAll("[data-clear-mandate]").forEach(function (btn) {
    btn.onclick = function () {
      actions = clearMandate(actions);
      saveActions(actions);
      setView("tagView", { selectedTag: appState.selectedTag });
    };
  });

  document.querySelectorAll("[data-close]").forEach(function (btn) {
    btn.onclick = function () {
      actions = closeAction(actions, btn.dataset.close);
      saveActions(actions);
      setView("tagView", { selectedTag: appState.selectedTag });
    };
  });

  document.querySelectorAll("[data-reopen]").forEach(function (btn) {
    btn.onclick = function () {
      actions = reopenAction(actions, btn.dataset.reopen);
      saveActions(actions);
      setView("tagView", { selectedTag: appState.selectedTag });
    };
  });

  document.querySelectorAll("[data-delete]").forEach(function (btn) {
    btn.onclick = function () {
      if (!confirm("Delete action?")) return;
      actions = deleteAction(actions, btn.dataset.delete);
      saveActions(actions);
      setView("tagView", { selectedTag: appState.selectedTag });
    };
  });
}

function bindTagChipEvents() {
  document.querySelectorAll("[data-tag]").forEach(function (btn) {
    btn.onclick = function () {
      setView("tagView", { selectedTag: btn.dataset.tag });
    };
  });
}

document.addEventListener("DOMContentLoaded", function () {
  appState.currentView = getDefaultView();
  renderCurrentView();
});

if ("serviceWorker" in navigator) {
  window.addEventListener("load", function () {
    navigator.serviceWorker.register("service-worker.js")
      .then(function () {
        console.log("Service worker registered");
      })
      .catch(function (error) {
        console.error("Service worker registration failed:", error);
      });
  });
}