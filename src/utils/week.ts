
export function getWeekRange(
  dateValue: string,
  weekStartsOn = 1
) {
  if (weekStartsOn < 0 || weekStartsOn > 6) {
    throw new Error('Week start must be between 0 and 6');
  }

  const date = new Date(`${dateValue}T00:00:00`);

  if (Number.isNaN(date.getTime())) {
    throw new Error('Invalid date');
  }

  const start = new Date(date);
  const day = start.getDay();

  const offset = (day - weekStartsOn + 7) % 7;

  start.setDate(start.getDate() - offset);

  const end = new Date(start);
  end.setDate(end.getDate() + 6);

  const toISODate = (value: Date) => {
    const year = value.getFullYear();
    const month = String(value.getMonth() + 1).padStart(2, '0');
    const dayValue = String(value.getDate()).padStart(2, '0');

    return `${year}-${month}-${dayValue}`;
  };

  return {
    startDate: toISODate(start),
    endDate: toISODate(end)
  };
}
