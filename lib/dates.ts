// Ημερομηνίες στα ελληνικά. Τα «YYYY-MM-DD» διαβάζονται ως τοπική ημέρα.
export const fromKey = (key: string) => new Date(`${key}T00:00:00`);

export const shortDay = (date: Date) => date.toLocaleDateString('el-GR', { weekday: 'short', day: 'numeric', month: 'numeric' });

export const longDay = (date: Date) => date.toLocaleDateString('el-GR', { weekday: 'long', day: 'numeric', month: 'long' });

const WEEKDAYS = ['την Κυριακή', 'τη Δευτέρα', 'την Τρίτη', 'την Τετάρτη', 'την Πέμπτη', 'την Παρασκευή', 'το Σάββατο'];

// «το Σάββατο 19/12»
export const onDay = (date: Date) => `${WEEKDAYS[date.getDay()]} ${date.getDate()}/${date.getMonth() + 1}`;
