function createAction(title, dueDate, tagInput) {
  const now = new Date().toISOString();

  const tags = tagInput
    ? tagInput.split(",").map(function (t) {
        return t.trim();
      }).filter(function (t) {
        return t.length > 0;
      })
    : [];

  return {
    id: Date.now().toString(),
    title: title,
    dueDate: dueDate || "",
    tags: tags,
    status: "open",
    isMandate: false,
    createdAt: now,
    updatedAt: now,
    closedAt: null
  };
}

function closeAction(actions, id) {
  const action = actions.find(function (a) {
    return a.id === id;
  });

  if (action) {
    action.status = "closed";
    action.closedAt = new Date().toISOString();
    action.updatedAt = new Date().toISOString();
    action.isMandate = false;
  }

  return actions;
}

function reopenAction(actions, id) {
  const action = actions.find(function (a) {
    return a.id === id;
  });

  if (action) {
    action.status = "open";
    action.closedAt = null;
    action.updatedAt = new Date().toISOString();
  }

  return actions;
}

function deleteAction(actions, id) {
  const action = actions.find(function (a) {
    return a.id === id;
  });

  if (action) {
    action.status = "deleted";
    action.updatedAt = new Date().toISOString();
    action.isMandate = false;
  }

  return actions;
}

function restoreAction(actions, id) {
  const action = actions.find(function (a) {
    return a.id === id;
  });

  if (action) {
    action.status = "open";
    action.closedAt = null;
    action.updatedAt = new Date().toISOString();
  }

  return actions;
}

function purgeAction(actions, id) {
  return actions.filter(function (a) {
    return a.id !== id;
  });
}

function updateAction(actions, id, updatedFields) {
  const action = actions.find(function (a) {
    return a.id === id;
  });

  if (action) {
    if (updatedFields.title !== undefined) {
      action.title = updatedFields.title;
    }

    if (updatedFields.dueDate !== undefined) {
      action.dueDate = updatedFields.dueDate;
    }

    if (updatedFields.tags !== undefined) {
      action.tags = updatedFields.tags;
    }

    action.updatedAt = new Date().toISOString();
  }

  return actions;
}

function setMandate(actions, id) {
  actions.forEach(function (action) {
    action.isMandate = action.id === id;
    action.updatedAt = new Date().toISOString();
  });

  return actions;
}

function clearMandate(actions) {
  actions.forEach(function (action) {
    action.isMandate = false;
    action.updatedAt = new Date().toISOString();
  });

  return actions;
}