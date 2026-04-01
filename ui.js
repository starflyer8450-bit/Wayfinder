function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getStatusCounts(actions) {
  return {
    open: actions.filter(function (a) {
      return !a.status || a.status === "open";
    }).length,
    closed: actions.filter(function (a) {
      return a.status === "closed";
    }).length,
    deleted: actions.filter(function (a) {
      return a.status === "deleted";
    }).length
  };
}

function getFilteredActions(actions, mode) {
  if (mode === "all") {
    return actions.filter(function (a) {
      return a.status === "open" || a.status === "closed" || !a.status;
    });
  }

  if (mode === "open") {
    return actions.filter(function (a) {
      return !a.status || a.status === "open";
    });
  }

  if (mode === "closed") {
    return actions.filter(function (a) {
      return a.status === "closed";
    });
  }

  if (mode === "deleted") {
    return actions.filter(function (a) {
      return a.status === "deleted";
    });
  }

  return actions.filter(function (a) {
    return a.status !== "deleted";
  });
}

function getTagCounts(actions) {
  const counts = {};

  actions
    .filter(function (action) {
      return action.status !== "deleted";
    })
    .forEach(function (action) {
      const tags = Array.isArray(action.tags) ? action.tags : [];

      tags.forEach(function (tag) {
        if (!counts[tag]) {
          counts[tag] = 0;
        }
        counts[tag] += 1;
      });
    });

  return counts;
}

function getTagOptions(actions, selectedTag) {
  const tags = Object.keys(getTagCounts(actions)).sort();

  return tags.map(function (tag) {
    return `<option value="${escapeHtml(tag)}" ${selectedTag === tag ? "selected" : ""}>${escapeHtml(tag)}</option>`;
  }).join("");
}

function getActionsByTag(actions, tag) {
  return actions.filter(function (action) {
    if (action.status === "deleted") {
      return false;
    }

    const tags = Array.isArray(action.tags) ? action.tags : [];
    return tags.includes(tag);
  });
}

function getTodayString() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getUrgencyBucket(dueDate) {
  if (!dueDate) return "someday";

  const today = getTodayString();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split("T")[0];

  if (dueDate < today) return "overdue";
  if (dueDate === today) return "today";
  if (dueDate === tomorrowStr) return "tomorrow";

  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);
  const nextWeekStr = nextWeek.toISOString().split("T")[0];

  if (dueDate <= nextWeekStr) return "thisWeek";

  const now = new Date();
  const due = new Date(dueDate);

  if (
    due.getFullYear() === now.getFullYear() &&
    due.getMonth() === now.getMonth()
  ) {
    return "thisMonth";
  }

  return "someday";
}

function formatUrgencyLabel(urgency) {
  if (urgency === "overdue") return "Overdue";
  if (urgency === "today") return "Today";
  if (urgency === "tomorrow") return "Tomorrow";
  if (urgency === "thisWeek") return "This Week";
  if (urgency === "thisMonth") return "This Month";
  return "Someday";
}

function getSmartViewActions(actions, smartView) {
  const today = getTodayString();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split("T")[0];

  if (smartView === "today") {
    return actions.filter(function (a) {
      return (!a.status || a.status === "open") && a.dueDate === today;
    });
  }

  if (smartView === "overdue") {
    return actions.filter(function (a) {
      return (!a.status || a.status === "open") && a.dueDate && a.dueDate < today;
    });
  }

  if (smartView === "tomorrow") {
    return actions.filter(function (a) {
      return (!a.status || a.status === "open") && a.dueDate === tomorrowStr;
    });
  }

  return [];
}

function applyCombinedFilters(actions, urgencyFilter, tagFilter) {
  let filtered = actions;

  if (urgencyFilter && urgencyFilter !== "all") {
    filtered = filtered.filter(function (a) {
      return getUrgencyBucket(a.dueDate) === urgencyFilter;
    });
  }

  if (tagFilter && tagFilter !== "all") {
    filtered = filtered.filter(function (a) {
      const tags = Array.isArray(a.tags) ? a.tags : [];
      return tags.includes(tagFilter);
    });
  }

  return filtered;
}

function formatDate(dateStr) {
  return dateStr || "-";
}

function renderTagChips(tags) {
  if (!Array.isArray(tags) || tags.length === 0) {
    return `<p class="meta">Tags: -</p>`;
  }

  const chips = tags.map(function (tag) {
    return `<button type="button" class="tagChip" data-tag="${escapeHtml(tag)}">${escapeHtml(tag)}</button>`;
  }).join("");

  return `<div class="tagChipRow"><span class="meta"><strong>Tags:</strong></span> ${chips}</div>`;
}

function getMandate(actions) {
  return actions.find(function (action) {
    return action.isMandate && action.status === "open";
  }) || null;
}

function getUrgencyScore(action) {
  const urgency = getUrgencyBucket(action.dueDate);

  if (urgency === "overdue") return 100;
  if (urgency === "today") return 90;
  if (urgency === "tomorrow") return 70;
  if (urgency === "thisWeek") return 50;
  if (urgency === "thisMonth") return 30;
  return 10;
}

function getTagBoost(action, preferredTag) {
  if (!preferredTag) return 0;

  const tags = Array.isArray(action.tags) ? action.tags : [];

  return tags.includes(preferredTag) ? 15 : 0;
}

function getSuggestedMandate(actions, preferredTag) {
  const candidates = actions.filter(function (action) {
    return (!action.status || action.status === "open");
  });

  if (candidates.length === 0) return null;

  const sorted = candidates.slice().sort(function (a, b) {
    const scoreA = getUrgencyScore(a) + getTagBoost(a, preferredTag);
    const scoreB = getUrgencyScore(b) + getTagBoost(b, preferredTag);

    if (scoreB !== scoreA) {
      return scoreB - scoreA;
    }

    // tie-breaker 1: earlier due date
    const dueA = a.dueDate || "9999-12-31";
    const dueB = b.dueDate || "9999-12-31";

    if (dueA < dueB) return -1;
    if (dueA > dueB) return 1;

    // tie-breaker 2: older task
    const createdA = a.createdAt || "";
    const createdB = b.createdAt || "";

    if (createdA < createdB) return -1;
    if (createdA > createdB) return 1;

    return 0;
  });

  return sorted[0];
}

function getMandateCandidates(actions, preferredTag) {
  const candidates = actions.filter(function (action) {
    return (!action.status || action.status === "open");
  });

  return candidates.slice().sort(function (a, b) {
    const scoreA = getUrgencyScore(a) + getTagBoost(a, preferredTag);
    const scoreB = getUrgencyScore(b) + getTagBoost(b, preferredTag);

    if (scoreB !== scoreA) {
      return scoreB - scoreA;
    }

    const dueA = a.dueDate || "9999-12-31";
    const dueB = b.dueDate || "9999-12-31";
    if (dueA < dueB) return -1;
    if (dueA > dueB) return 1;

    const createdA = a.createdAt || "";
    const createdB = b.createdAt || "";
    if (createdA < createdB) return -1;
    if (createdA > createdB) return 1;

    return 0;
  });
}

function renderMandateOption(action, isSuggested) {
  return `
    <div class="card">
      <h3>${escapeHtml(action.title)}</h3>
      ${isSuggested ? `<p class="meta"><strong>Suggested</strong></p>` : ""}
      <p class="meta">Urgency: ${formatUrgencyLabel(getUrgencyBucket(action.dueDate))}</p>
      <p class="meta">Due Date: ${escapeHtml(formatDate(action.dueDate))}</p>
      ${renderTagChips(action.tags)}
      <div class="buttonRow">
        <button type="button" data-assume-mandate="${action.id}" class="buttonPrimary">Assume Mandate</button>
      </div>
    </div>
  `;
}

function sortMandateFirst(actions) {
  return actions.slice().sort(function (a, b) {
    if (a.isMandate && !b.isMandate) return -1;
    if (!a.isMandate && b.isMandate) return 1;
    return 0;
  });
}

function renderMandateBadge(action) {
  if (!action.isMandate) {
    return "";
  }

  return `<p class="meta"><strong>Mandate:</strong> Active</p>`;
}

function renderMandateButton(action) {
  if (action.status !== "open" && action.status !== undefined) {
    return "";
  }

  if (action.isMandate) {
    return `<button type="button" data-clear-mandate="${action.id}" class="buttonSecondary">Clear Mandate</button>`;
  }

  return `<button type="button" data-mandate="${action.id}" class="buttonPrimary">Make Mandate</button>`;
}

function renderMainView(actions) {
  const app = document.getElementById("app");
  const counts = getStatusCounts(actions);
  const mandate = getMandate(actions);
  const suggestedMandate = mandate
  ? null
  : getSuggestedMandate(actions, window.appState?.preferredTag);

  app.innerHTML = `
    <div class="panel">
      <h1>Wayfinder</h1>

      ${mandate ? `
        <div class="summaryCard">
          <strong>Mandate of the Day:</strong><br />
          ${escapeHtml(mandate.title)}
        </div>
      ` : `
        <div class="summaryCard">
          <strong>Mandate of the Day:</strong><br />
          None assigned
        </div>
      `}

      ${suggestedMandate ? `
        <div class="summaryCard">
          <strong>Suggested Mandate:</strong><br />
          ${escapeHtml(suggestedMandate.title)}<br />
          <span class="meta">Urgency: ${formatUrgencyLabel(getUrgencyBucket(suggestedMandate.dueDate))}</span>
<div class="summaryCard">
  <strong>Focus Tag:</strong><br />

  <select id="preferredTagSelect">
    <option value="">None</option>
    ${getTagOptions(actions)}
  </select>
</div>
          <div class="buttonRow" style="margin-top: 10px;">
            <button id="assumeSuggestedMandateBtn" type="button" class="buttonPrimary" data-suggested-mandate="${suggestedMandate.id}">Assume Mandate</button>
          </div>
        </div>
      ` : ""}

      <div class="summaryRow">
        <div class="summaryCard"><strong>Open:</strong> ${counts.open}</div>
        <div class="summaryCard"><strong>Closed:</strong> ${counts.closed}</div>
        <div class="summaryCard"><strong>Deleted:</strong> ${counts.deleted}</div>
      </div>

      <div class="buttonRow">
        <button id="goAddActionBtn" type="button" class="buttonPrimary">Add Action</button>
        <button id="goViewActionsBtn" type="button">View Actions</button>
        <button id="goEditActionsBtn" type="button">Edit Actions</button>
        <button id="goViewTagsBtn" type="button">View by Tag</button>
        <button id="goSmartViewsBtn" type="button">Smart Views</button>
      </div>
    </div>
  `;
}

function renderViewMenu() {
  const app = document.getElementById("app");

  app.innerHTML = `
    <div class="panel">
      <h1>View Actions</h1>
      <div class="buttonRow">
        <button id="viewAllBtn" type="button">View All</button>
        <button id="viewOpenBtn" type="button">View Open</button>
        <button id="viewClosedBtn" type="button">View Closed</button>
        <button id="viewDeletedBtn" type="button">View Deleted</button>
      </div>
      <div class="buttonRow">
        <button id="returnMainBtn" type="button">Return</button>
      </div>
    </div>
  `;
}

function renderSmartViewsMenu() {
  const app = document.getElementById("app");

  app.innerHTML = `
    <div class="panel">
      <h1>Smart Views</h1>
      <div class="buttonRow">
        <button id="smartTodayBtn" type="button">Today</button>
        <button id="smartOverdueBtn" type="button">Overdue</button>
        <button id="smartTomorrowBtn" type="button">Tomorrow</button>
      </div>
      <div class="buttonRow">
        <button id="returnMainBtn" type="button">Return</button>
      </div>
    </div>
  `;
}

function renderSmartViewList(actions, smartView) {
  const app = document.getElementById("app");
  const filtered = sortMandateFirst(getSmartViewActions(actions, smartView));

  let heading = "Smart View";
  if (smartView === "today") heading = "Today";
  if (smartView === "overdue") heading = "Overdue";
  if (smartView === "tomorrow") heading = "Tomorrow";

  let html = `
    <div class="panel">
      <h1>${heading}</h1>
      <div class="buttonRow">
        <button id="returnSmartViewsBtn" type="button">Return</button>
      </div>
    </div>
  `;

  if (filtered.length === 0) {
    html += `
      <div class="emptyState">
        No actions in this view.
      </div>
    `;
    app.innerHTML = html;
    return;
  }

  html += `<div class="actionList">`;

  filtered.forEach(function (action) {
    html += `
      <div class="card">
        <h3>${escapeHtml(action.title)}</h3>
        ${renderMandateBadge(action)}
        <p class="meta">Urgency: ${formatUrgencyLabel(getUrgencyBucket(action.dueDate))}</p>
        <p class="meta">Due Date: ${escapeHtml(formatDate(action.dueDate))}</p>
        ${renderTagChips(action.tags)}
        <div class="buttonRow">
          ${renderMandateButton(action)}
          ${(action.status === "open" || !action.status)
            ? `<button type="button" data-close="${action.id}" class="buttonSuccess">Mark Complete</button>`
            : ""}
          <button type="button" data-delete="${action.id}" class="buttonDanger">Delete</button>
        </div>
      </div>
    `;
  });

  html += `</div>`;
  app.innerHTML = html;
}

function renderActionList(actions, mode, urgencyFilter, tagFilter) {
  const app = document.getElementById("app");
  const baseFiltered = getFilteredActions(actions, mode);

  const filtered = mode === "deleted"
    ? sortMandateFirst(baseFiltered)
    : sortMandateFirst(applyCombinedFilters(baseFiltered, urgencyFilter, tagFilter));

  let heading = "Actions";
  if (mode === "all") heading = "All Actions";
  if (mode === "open") heading = "Open Actions";
  if (mode === "closed") heading = "Closed Actions";
  if (mode === "deleted") heading = "Deleted Actions";

  let html = `
    <div class="panel">
      <h1>${heading}</h1>

      ${mode !== "deleted" ? `
      <label for="urgencyFilter">Urgency</label>
      <select id="urgencyFilter">
        <option value="all" ${urgencyFilter === "all" ? "selected" : ""}>All</option>
        <option value="overdue" ${urgencyFilter === "overdue" ? "selected" : ""}>Overdue</option>
        <option value="today" ${urgencyFilter === "today" ? "selected" : ""}>Today</option>
        <option value="tomorrow" ${urgencyFilter === "tomorrow" ? "selected" : ""}>Tomorrow</option>
        <option value="thisWeek" ${urgencyFilter === "thisWeek" ? "selected" : ""}>This Week</option>
        <option value="thisMonth" ${urgencyFilter === "thisMonth" ? "selected" : ""}>This Month</option>
        <option value="someday" ${urgencyFilter === "someday" ? "selected" : ""}>Someday</option>
      </select>

      <label for="tagFilter">Tag</label>
      <select id="tagFilter">
        <option value="all" ${!tagFilter || tagFilter === "all" ? "selected" : ""}>All</option>
        ${getTagOptions(actions, tagFilter)}
      </select>
      ` : ""}

      <div class="buttonRow">
        ${mode !== "deleted" ? `<button id="applyFiltersBtn" type="button" class="buttonPrimary">Apply Filters</button>` : ""}
        ${mode !== "deleted" ? `<button id="clearFiltersBtn" type="button">Clear Filters</button>` : ""}
        <button id="returnViewMenuBtn" type="button">Return</button>
      </div>
    </div>
  `;

  if (filtered.length === 0) {
    html += `
      <div class="emptyState">No actions in this view.</div>
    `;
    app.innerHTML = html;
    return;
  }

  html += `<div class="actionList">`;

  filtered.forEach(function (action) {
    const showStatus = mode === "all" || mode === "deleted";

    html += `
      <div class="card ${action.isMandate ? "mandateCard" : ""}">
        <h3>${escapeHtml(action.title)}</h3>
        ${renderMandateBadge(action)}
        <p class="meta">Urgency: ${formatUrgencyLabel(getUrgencyBucket(action.dueDate))}</p>
        <p class="meta">Due Date: ${escapeHtml(formatDate(action.dueDate))}</p>
        ${renderTagChips(action.tags)}
        ${showStatus ? `<p class="meta">Status: ${escapeHtml(action.status || "open")}</p>` : ""}
        <div class="buttonRow">
          ${mode !== "deleted" ? renderMandateButton(action) : ""}
          ${(action.status === "open" || !action.status)
            ? `<button type="button" data-close="${action.id}" class="buttonSuccess">Mark Complete</button>`
            : ""}
          ${action.status === "closed"
            ? `<button type="button" data-reopen="${action.id}" class="buttonPrimary">Reopen</button>`
            : ""}
          ${action.status === "deleted"
            ? `<button type="button" data-restore="${action.id}" class="buttonPrimary">Restore</button>`
            : `<button type="button" data-delete="${action.id}" class="buttonDanger">Delete</button>`}
          ${action.status === "deleted"
            ? `<button type="button" data-purge="${action.id}" class="buttonDanger">Purge</button>`
            : ""}
        </div>
      </div>
    `;
  });

  html += `</div>`;
  app.innerHTML = html;
}

function renderAddForm() {
  const app = document.getElementById("app");

  app.innerHTML = `
    <div class="panel">
      <h1>Add Action</h1>

      <label for="title">Title</label>
      <input id="title" type="text" placeholder="Title" />

      <label for="dueDate">Due Date</label>
      <input id="dueDate" type="date" />

      <label for="tag">Tags</label>
      <input id="tag" type="text" placeholder="Tags (comma separated)" />

      <div class="buttonRow">
        <button id="saveAddBtn" type="button" class="buttonPrimary">Save</button>
        <button id="cancelAddBtn" type="button">Return</button>
      </div>
    </div>
  `;
}

function renderEditList(actions) {
  const app = document.getElementById("app");

  const editableActions = sortMandateFirst(actions.filter(function (action) {
    return action.status !== "deleted";
  }));

  let html = `
    <div class="panel">
      <h1>Edit Actions</h1>
      <div class="buttonRow">
        <button id="returnMainBtn" type="button">Return</button>
      </div>
    </div>
  `;

  if (editableActions.length === 0) {
    html += `
      <div class="emptyState">
        No actions available to edit.
      </div>
    `;
    app.innerHTML = html;
    return;
  }

  html += `<div class="actionList">`;

  editableActions.forEach(function (action) {
    html += `
      <div class="selectableRow">
        <h3>${escapeHtml(action.title)}</h3>
        ${renderMandateBadge(action)}
        <p class="meta">Urgency: ${formatUrgencyLabel(getUrgencyBucket(action.dueDate))}</p>
        <p class="meta">Due Date: ${escapeHtml(formatDate(action.dueDate))}</p>
        ${renderTagChips(action.tags)}
        <p class="meta">Status: ${escapeHtml(action.status || "open")}</p>
        <div class="buttonRow">
          <button type="button" data-edit="${action.id}">Edit</button>
        </div>
      </div>
    `;
  });

  html += `</div>`;
  app.innerHTML = html;
}

function renderEditForm(action) {
  const app = document.getElementById("app");

  app.innerHTML = `
    <div class="panel">
      <h1>Edit Action</h1>

      <label for="editTitle">Title</label>
      <input id="editTitle" type="text" value="${escapeHtml(action.title)}" />

      <label for="editDueDate">Due Date</label>
      <input id="editDueDate" type="date" value="${escapeHtml(action.dueDate || "")}" />

      <label for="editTags">Tags</label>
      <input id="editTags" type="text" value="${escapeHtml(action.tags ? action.tags.join(", ") : "")}" />

      <p class="meta">Urgency: ${formatUrgencyLabel(getUrgencyBucket(action.dueDate))}</p>
      ${renderMandateBadge(action)}

      <div class="buttonRow">
        <button id="saveEditBtn" type="button" class="buttonPrimary">Save</button>
        <button id="cancelEditBtn" type="button">Return</button>
      </div>
    </div>
  `;
}

function renderTagSummary(actions) {
  const app = document.getElementById("app");
  const tagCounts = getTagCounts(actions);
  const tags = Object.keys(tagCounts).sort(function (a, b) {
    return a.localeCompare(b);
  });

  let html = `
    <div class="panel">
      <h1>Tags</h1>
      <div class="buttonRow">
        <button id="returnMainBtn" type="button">Return</button>
      </div>
    </div>
  `;

  if (tags.length === 0) {
    html += `
      <div class="emptyState">
        No tags found yet.
      </div>
    `;
    app.innerHTML = html;
    return;
  }

  html += `<div class="actionList">`;

  tags.forEach(function (tag) {
    html += `
      <div class="selectableRow">
        <h3>${escapeHtml(tag)}</h3>
        <p class="meta">Actions: ${tagCounts[tag]}</p>
        <div class="buttonRow">
          <button type="button" data-tag-view="${escapeHtml(tag)}">View Tag</button>
        </div>
      </div>
    `;
  });

  html += `</div>`;
  app.innerHTML = html;
}

function renderMandateRitualView(actions, preferredTag) {
  const app = document.getElementById("app");
  const candidates = getMandateCandidates(actions, preferredTag).slice(0, 3);

  let html = `
    <div class="panel">
      <h1>Assume Mandate of the Watch</h1>
      <p class="meta">Choose the work that will stand foremost.</p>
      <div class="buttonRow">
        <button id="dismissMandateRitualBtn" type="button">Dismiss</button>
      </div>
    </div>
  `;

  if (candidates.length === 0) {
    html += `
      <div class="emptyState">
        No open actions available for mandate selection.
      </div>
    `;
    app.innerHTML = html;
    return;
  }

  html += `<div class="actionList">`;

  candidates.forEach(function (action, index) {
    html += renderMandateOption(action, index === 0);
  });

  html += `</div>`;
  app.innerHTML = html;
}

function renderTagView(actions, tag) {
  const app = document.getElementById("app");
  const taggedActions = sortMandateFirst(getActionsByTag(actions, tag));

  let html = `
    <div class="panel">
      <h1>Tag: ${escapeHtml(tag)}</h1>
      <div class="buttonRow">
        <button id="returnTagSummaryBtn" type="button">Return</button>
      </div>
    </div>
  `;

  if (taggedActions.length === 0) {
    html += `
      <div class="emptyState">
        No actions found for this tag.
      </div>
    `;
    app.innerHTML = html;
    return;
  }

  html += `<div class="actionList">`;

  taggedActions.forEach(function (action) {
    html += `
      <div class="card">
        <h3>${escapeHtml(action.title)}</h3>
        ${renderMandateBadge(action)}
        <p class="meta">Urgency: ${formatUrgencyLabel(getUrgencyBucket(action.dueDate))}</p>
        <p class="meta">Due Date: ${escapeHtml(formatDate(action.dueDate))}</p>
        ${renderTagChips(action.tags)}
        <p class="meta">Status: ${escapeHtml(action.status || "open")}</p>
        <div class="buttonRow">
          ${renderMandateButton(action)}
          ${(action.status === "open" || !action.status)
            ? `<button type="button" data-close="${action.id}" class="buttonSuccess">Mark Complete</button>`
            : ""}
          ${action.status === "closed"
            ? `<button type="button" data-reopen="${action.id}" class="buttonPrimary">Reopen</button>`
            : ""}
          <button type="button" data-delete="${action.id}" class="buttonDanger">Delete</button>
        </div>
      </div>
    `;
  });

  html += `</div>`;
  app.innerHTML = html;
}