export type Task = {
  id: string;
  title: string;
  due_date: string | null;
  due_time: string | null;
  priority: string;
  category: string;
  done: boolean;
  note: string | null;
  add_alarm: boolean;
  user_id?: string;
  shared_with_email?: string | null;
};

export type EventRow = {
  id: string;
  title: string;
  date: string;
  start_time: string | null;
  duration_min: number;
  location: string | null;
  description: string | null;
  category: string;
  color: string;
  repeat: string;
  reminder_min: number | null;
  importance: string;
  add_alarm: boolean;
};

/** Someone else's task that was shared with this account. */
export function isReceivedTask(task: { user_id?: string } | null | undefined, myId: string | undefined) {
  return !!task?.user_id && !!myId && task.user_id !== myId;
}

/** Only open the iPhone shortcut when alarm details actually change. */
export function shouldOpenReminder(
  enabled: boolean,
  date: string,
  time: string,
  title: string,
  previous?: { enabled: boolean; date: string | null; time: string | null; title: string },
) {
  return (
    enabled &&
    (!previous?.enabled ||
      previous.date !== date ||
      previous.time !== time ||
      previous.title !== title)
  );
}
