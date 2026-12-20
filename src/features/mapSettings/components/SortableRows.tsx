import {
  type CollisionDetection,
  closestCenter,
  DndContext,
  type DragEndEvent,
  KeyboardSensor,
  type Modifier,
  PointerSensor,
  pointerWithin,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import clsx from 'clsx';
import {
  type CSSProperties,
  createContext,
  Fragment,
  type HTMLAttributes,
  type ReactElement,
  type ReactNode,
  useContext,
  useRef,
} from 'react';
import { MdDragIndicator } from 'react-icons/md';
import classes from './MapLayersPanel.module.css';

// The project adds no screen-reader-only text; dnd-kit would.
const NO_SCREEN_READER_TEXT = {
  screenReaderInstructions: { draggable: '' },
  announcements: {
    onDragStart: () => undefined,
    onDragOver: () => undefined,
    onDragEnd: () => undefined,
    onDragCancel: () => undefined,
  },
};

// The row under the pointer: the dragged row is held by its handle.
const underPointer: CollisionDetection = (args) => {
  const hits = pointerWithin(args);

  return hits.length ? hits : closestCenter(args);
};

export type Drag = {
  setNodeRef: (el: HTMLElement | null) => void;
  style: CSSProperties;
  handle: HTMLAttributes<HTMLElement>;
};

/**
 * Rows top first, the movable ones by a handle and only among each other;
 * `bottom` stays under them.
 */
export function SortableRows({
  items,
  movable,
  handleColumn,
  bottom,
  onMove,
  render,
}: {
  items: string[];
  /** Unset, all of them. */
  movable?: ReadonlySet<string>;
  /** Keeps the handles' column, for rows beside another list with handles. */
  handleColumn?: boolean;
  bottom?: ReactNode;
  onMove: (item: string, to: string) => void;
  render: (item: string, drag?: Drag) => ReactNode;
}): ReactElement {
  const ref = useRef<HTMLDivElement>(null);

  // Up and down within the movable rows' box only.
  const within: Modifier = ({ transform, draggingNodeRect }) => {
    const box = ref.current?.getBoundingClientRect();

    return {
      ...transform,
      x: 0,
      y:
        box && draggingNodeRect
          ? Math.min(
              Math.max(transform.y, box.top - draggingNodeRect.top),
              box.bottom - draggingNodeRect.bottom,
            )
          : transform.y,
    };
  };

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    }),
  );

  // A lone movable row has nowhere to go, so it gets no handle.
  const movables = movable ? items.filter((item) => movable.has(item)) : items;

  const sortable = movables.length > 1 ? movables : [];

  const sortableSet = new Set(sortable);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (over && active.id !== over.id) {
      onMove(String(active.id), String(over.id));
    }
  };

  return (
    <HandleColumnContext.Provider value={handleColumn || sortable.length > 0}>
      <DndContext
        sensors={sensors}
        collisionDetection={underPointer}
        onDragEnd={handleDragEnd}
        accessibility={NO_SCREEN_READER_TEXT}
        modifiers={[within]}
      >
        <SortableContext
          items={sortable}
          strategy={verticalListSortingStrategy}
        >
          <div ref={ref}>
            {items.map((item) =>
              sortableSet.has(item) ? (
                <SortableItem key={item} id={item} render={render} />
              ) : (
                <Fragment key={item}>{render(item)}</Fragment>
              ),
            )}
          </div>
        </SortableContext>
      </DndContext>

      {bottom}
    </HandleColumnContext.Provider>
  );
}

function SortableItem({
  id,
  render,
}: {
  id: string;
  render: (item: string, drag?: Drag) => ReactNode;
}): ReactNode {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id });

  return render(id, {
    setNodeRef,
    style: {
      transform: CSS.Translate.toString(transform),
      transition,
      // Above its neighbours while carried.
      position: isDragging ? 'relative' : undefined,
      zIndex: isDragging ? 1 : undefined,
    },
    // Focusable for the keyboard sensor; no screen-reader attributes.
    handle: { tabIndex: attributes.tabIndex, ...listeners },
  });
}

/**
 * Whether the list keeps a column for drag handles: where any row has one, so
 * the names beside it line up.
 */
const HandleColumnContext = createContext(false);

/**
 * A row's handle, which alone starts a drag (on touch it mustn't scroll); without
 * `drag` its space, where other rows have one.
 */
export function DragHandle({
  drag,
  className = 'text-muted',
}: {
  drag: Drag | undefined;
  className?: string;
}): ReactNode {
  const handleColumn = useContext(HandleColumnContext);

  return drag ? (
    <span
      className={clsx('d-inline-flex flex-shrink-0', className)}
      style={{ cursor: 'grab', touchAction: 'none' }}
      {...drag.handle}
    >
      <MdDragIndicator />
    </span>
  ) : (
    handleColumn && <span className={classes.handleSpace} />
  );
}
