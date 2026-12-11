import { useState } from 'react';

export function moveItem(list, from, to) {
  if (to < 0 || to >= list.length || from === to) return list;
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

// Native HTML5 drag and drop for reordering a list. Spread the returned
// props onto each row: <div {...dragProps(index)}>. Up/down buttons use
// moveItem() directly, so keyboard and touch users can reorder too.
export function useDragSort(items, onChange) {
  const [dragIndex, setDragIndex] = useState(null);
  const [overIndex, setOverIndex] = useState(null);

  const dragProps = (index) => ({
    draggable: true,
    onDragStart: (e) => {
      setDragIndex(index);
      e.dataTransfer.effectAllowed = 'move';
    },
    onDragOver: (e) => {
      e.preventDefault();
      if (overIndex !== index) setOverIndex(index);
    },
    onDrop: (e) => {
      e.preventDefault();
      if (dragIndex !== null) onChange(moveItem(items, dragIndex, index));
      setDragIndex(null);
      setOverIndex(null);
    },
    onDragEnd: () => {
      setDragIndex(null);
      setOverIndex(null);
    },
  });

  return { dragProps, dragIndex, overIndex };
}
