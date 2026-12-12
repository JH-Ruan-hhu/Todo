// Keep a stable array for the recovered views, including delayed animations.
// Native replies arrive in WebView order. Later edits replace individual objects,
// leaving any "before" references held by an undo action intact.
const todoRows = [];
const todoPositions = new Map();
function todoReceiveTasks(command, result) {
  if (command==='create_batch' && Array.isArray(result?.addedTasks)) {
    for (const row of result.addedTasks) {
      todoPositions.set(row.id,todoRows.length);
      todoRows.push(row);
    }
    return todoRows;
  }
  if (result?.taskDelta) {
    const row = result.taskDelta;
    const index = todoPositions.get(row.id);
    if (result.visible) {
      if (index === undefined) {
        todoPositions.set(row.id, todoRows.length);
        todoRows.push(row);
      } else todoRows[index] = row;
    } else if (index !== undefined) {
      todoRows.splice(index, 1);
      todoPositions.delete(row.id);
      for (let i=index; i<todoRows.length; ++i) todoPositions.set(todoRows[i].id, i);
    }
    return todoRows;
  }
  if (Array.isArray(result) && /^(list_tasks|complete_task|reopen_task|restore_task|set_repeat_task|stop_repeat_task|restore_repeat_task|skip_repeat_task|reorder_task|set_simple_mode|restore_order)$/.test(command)) {
    todoRows.length = 0;
    todoPositions.clear();
    for (const row of result) {
      todoPositions.set(row.id,todoRows.length);
      todoRows.push(row);
    }
    return todoRows;
  }
  return result;
}
