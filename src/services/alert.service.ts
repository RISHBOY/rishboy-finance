import { notificationService } from './notification.service';

const ALERT_KEY = 'finance-budget-alerts';

export const alertService = {
  async checkBudget(budgetId: string, spent: number, planned: number) {
    if (planned <= 0) return;

    const percentage = (spent / planned) * 100;

    const key = `${ALERT_KEY}-${budgetId}-${Math.floor(percentage / 10)}`;

    if (percentage < 80) return;
    if (localStorage.getItem(key)) return;

    const title =
      percentage >= 100 ? 'Budget exceeded' : 'Budget warning';

    const body =
      percentage >= 100
        ? 'You have exceeded your planned budget.'
        : 'You have used 80% or more of your planned budget.';

    const sent = await notificationService.show(title, body);

    if (sent) {
      localStorage.setItem(key, '1');
    }
  }
};