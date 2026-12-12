// Delayed animations keep this array by reference. Replace individual objects
// so a pending undo still has its original values.
const todoRows = [];
const todoPositions = new Map();
const todoActive = new Map();
const todoFind = id => todoRows[todoPositions.get(id)];

function todoPut(row) {
  const index = todoPositions.get(row.id);
  if (index === undefined) {
    todoPositions.set(row.id, todoRows.length);
    todoRows.push(row);
  } else todoRows[index] = row;
  if (row.status === 'todo') todoActive.set(row.id, row);
  else todoActive.delete(row.id);
}

function todoReceiveTasks(command, result) {
  if (result?.view?.taskRows) {
    result.tasks = todoReceiveTasks(command, result.view);
    delete result.view;
    return result;
  }
  if (Array.isArray(result?.taskRows)) {
    todoRows.length = 0;
    todoPositions.clear();
    todoActive.clear();
    for (const row of result.taskRows) todoPut(row);
    C = result.upcoming;
    hi = new Map(result.suggestions.map(item => [item.id, item.parsed]));
    return todoRows;
  }
  if (command === 'create_batch' && Array.isArray(result?.addedTasks)) {
    for (const row of result.addedTasks) todoPut(row);
    for (const item of result.suggestions ?? []) hi.set(item.id, item.parsed);
    return todoRows;
  }
  if (!result?.taskDelta) return result;
  const row = result.taskDelta;
  const index = todoPositions.get(row.id);
  if (result.visible) todoPut(row);
  else if (index !== undefined) {
    // Display order is derived from quadrant, order and timestamps.
    const last = todoRows.pop();
    todoPositions.delete(row.id);
    todoActive.delete(row.id);
    if (index < todoRows.length) {
      todoRows[index] = last;
      todoPositions.set(last.id, index);
    }
  }
  if (result.suggestion) hi.set(row.id, result.suggestion);
  else hi.delete(row.id);
  if (row.repeat || result.upcoming || !result.visible) {
    const future = C.findIndex(item => item.id === row.id);
    if (future >= 0) {
      if (result.upcoming) C[future] = row;
      else C.splice(future, 1);
    } else if (result.upcoming) C.push(row);
  }
  return todoRows;
}
