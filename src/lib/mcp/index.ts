import { auth, defineMcp } from "@lovable.dev/mcp-js";
import getToday from "./tools/get-today";
import listTasks from "./tools/list-tasks";
import createTask from "./tools/create-task";
import updateTask from "./tools/update-task";
import completeTask from "./tools/complete-task";
import reopenTask from "./tools/reopen-task";
import deleteTask from "./tools/delete-task";
import listHabits from "./tools/list-habits";
import markHabit from "./tools/mark-habit";
import unmarkHabit from "./tools/unmark-habit";
import habitHistory from "./tools/habit-history";
import listTransactions from "./tools/list-transactions";
import createTransaction from "./tools/create-transaction";
import updateTransaction from "./tools/update-transaction";
import deleteTransaction from "./tools/delete-transaction";
import financeSummary from "./tools/finance-summary";
import listWorkouts from "./tools/list-workouts";
import logWorkout from "./tools/log-workout";
import markWorkoutDone from "./tools/mark-workout-done";
import getDietDay from "./tools/get-diet-day";
import logMeal from "./tools/log-meal";
import listGoals from "./tools/list-goals";
import updateGoalProgress from "./tools/update-goal-progress";
import listShopping from "./tools/list-shopping";
import addShoppingItem from "./tools/add-shopping-item";
import checkShoppingItem from "./tools/check-shopping-item";

// Vite inlines the stable project ref at build time; the runtime SUPABASE_URL may be a proxy
// whose host does not match the token issuer.
const projectRef = import.meta.env["VITE_SUPABASE_PROJECT_ID"] ?? "project-ref-unset";

export default defineMcp({
  name: "life-hub-v1",
  title: "Cerebrum V1",
  version: "0.1.0",
  instructions:
    "Ferramentas do Cerebrum para ler e alterar os dados do usuário autenticado: tarefas, hábitos, finanças, treinos, dieta, metas e compras. Comece por get_today para a visão do dia. Datas usam AAAA-MM-DD e horários HH:MM, no fuso de Brasília. Use sempre os ids devolvidos pelas ferramentas de listagem ou criação.",
  auth: auth.oauth.issuer({
    issuer: `https://${projectRef}.supabase.co/auth/v1`,
    acceptedAudiences: "authenticated",
  }),
  tools: [getToday, listTasks, createTask, updateTask, completeTask, reopenTask, deleteTask, listHabits, markHabit, unmarkHabit, habitHistory, listTransactions, createTransaction, updateTransaction, deleteTransaction, financeSummary, listWorkouts, logWorkout, markWorkoutDone, getDietDay, logMeal, listGoals, updateGoalProgress, listShopping, addShoppingItem, checkShoppingItem],
});
