// Η σημερινή ημερομηνία στην Ελλάδα (ο server τρέχει σε άλλη ζώνη ώρας).
export const todayInAthens = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Athens' }).format(new Date());
