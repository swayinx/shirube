import { test, expect } from 'vitest';
import { preserveContentTaskPrefix } from '../scripts/lib/content-task-order.mjs';

const lesson = (id, tasks) => ({ id, tasks: tasks.map(taskId => ({ id: taskId })) });

test('conserva el cursor Session v1 al ampliar un banco: tareas previas primero, nuevas al final', () => {
  const previous = { lessons: [lesson('lesson.a', ['task.a', 'task.b']), lesson('lesson.b', ['task.c'])] };
  const projected = { lessons: [lesson('lesson.b', ['task.c']), lesson('lesson.new', ['task.new.lesson']), lesson('lesson.a', ['task.a', 'task.new', 'task.b'])] };
  preserveContentTaskPrefix(previous, projected);
  expect(projected.lessons.map(value => value.id)).toEqual(['lesson.a', 'lesson.b', 'lesson.new']);
  expect(projected.lessons[0].tasks.map(task => task.id)).toEqual(['task.a', 'task.b', 'task.new']);
  const oldCursor = 1;
  expect(projected.lessons[0].tasks[oldCursor].id).toBe('task.b');
});

test('rechaza desaparición de lección o cambio de identidad de tarea previa', () => {
  expect(() => preserveContentTaskPrefix({ lessons: [lesson('lesson.old', ['task.a'])] }, { lessons: [] }))
    .toThrow(/elimina o cambia la identidad de la lección/u);
  expect(() => preserveContentTaskPrefix({ lessons: [lesson('lesson.a', ['task.a'])] }, { lessons: [lesson('lesson.a', ['task.renamed'])] }))
    .toThrow(/elimina o cambia la identidad de la tarea/u);
  const oldTask={id:'task.same-id',itemId:'item.old',kind:'reading',mode:'independent',objectiveId:'obj.old'};
  for(const field of ['itemId','kind','mode','objectiveId'])
    expect(()=>preserveContentTaskPrefix({lessons:[{id:'lesson.a',tasks:[oldTask]}]},
      {lessons:[{id:'lesson.a',tasks:[{...oldTask,[field]:'changed'}]}]})).toThrow(/requiere migración/u);
});
